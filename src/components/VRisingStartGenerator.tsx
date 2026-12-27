import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import FirewallPortLink from './FirewallPortLink';
import {
  VRISING_START_LIMITS,
  buildVRisingStartToolUrl,
  generateVRisingDockerCompose,
  generateVRisingWindowsScript,
  getDefaultVRisingStartConfig,
  validateVRisingStartConfig,
  type VRisingStartConfig,
} from '../utils/vRisingStartGenerator';

export interface VRisingStartGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['vRisingStartGenerator'];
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

export default function VRisingStartGenerator({
  lang,
  translations,
}: VRisingStartGeneratorProps) {
  const t = translations;
  const [config, setConfig] = useState<VRisingStartConfig>(() =>
    getDefaultVRisingStartConfig(lang),
  );
  const [format, setFormat] = useState<OutputFormat>('windows');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateConfig = <K extends keyof VRisingStartConfig>(
    key: K,
    value: VRisingStartConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const toolUrl = buildVRisingStartToolUrl(lang);
  const validation = useMemo(() => validateVRisingStartConfig(config), [config]);
  const output = useMemo(
    () =>
      format === 'windows'
        ? generateVRisingWindowsScript(config, lang, toolUrl)
        : generateVRisingDockerCompose(config, lang, toolUrl),
    [config, format, lang, toolUrl],
  );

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
      trackGoal('tool_copy', { tool: 'v-rising-start-script-generator', format });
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
    trackGoal('tool_download', { tool: 'v-rising-start-script-generator', format });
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
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-start">
        <div className="space-y-4">
          <section aria-labelledby="vrising-start-server-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="vrising-start-server-heading" className={sectionHeadingClassName}>
                {t.sections.server}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="vrising-start-server-name"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.serverName.label}
                  </label>
                  <input
                    id="vrising-start-server-name"
                    type="text"
                    value={config.serverName}
                    placeholder={t.fields.serverName.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="vrising-start-server-name-hint"
                    onChange={(event) => updateConfig('serverName', event.target.value)}
                    className={`mt-2 ${fieldControlClassName}`}
                  />
                  <p
                    id="vrising-start-server-name-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.serverName.hint}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="vrising-start-save-name"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.saveName.label}
                  </label>
                  <input
                    id="vrising-start-save-name"
                    type="text"
                    value={config.saveName}
                    placeholder={t.fields.saveName.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="vrising-start-save-name-hint"
                    onChange={(event) => updateConfig('saveName', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="vrising-start-save-name-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.saveName.hint}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="vrising-start-game-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.gamePort.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="vrising-start-game-port"
                      value={config.gamePort}
                      min={VRISING_START_LIMITS.port.min}
                      max={VRISING_START_LIMITS.port.max}
                      describedBy="vrising-start-game-port-hint"
                      onChange={(value) => updateConfig('gamePort', value)}
                    />
                  </div>
                  <p
                    id="vrising-start-game-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.gamePort.hint}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="vrising-start-query-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.queryPort.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="vrising-start-query-port"
                      value={config.queryPort}
                      min={VRISING_START_LIMITS.port.min}
                      max={VRISING_START_LIMITS.port.max}
                      describedBy="vrising-start-query-port-hint"
                      onChange={(value) => updateConfig('queryPort', value)}
                    />
                  </div>
                  <p
                    id="vrising-start-query-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.queryPort.hint}
                  </p>
                </div>
              </div>

              {validation.portConflict && (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300"
                >
                  {t.errors.portConflict}
                </p>
              )}

              <FirewallPortLink lang={lang} gameSlug="v-rising" />

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="vrising-start-max-users"
                    className="text-sm font-medium text-gray-300"
                  >
                    {t.fields.maxUsers.label}
                  </label>
                  <span className="rounded-md border border-red-400/30 bg-red-400/10 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-red-300">
                    {config.maxUsers}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    id="vrising-start-max-users-range"
                    type="range"
                    min={VRISING_START_LIMITS.maxUsers.min}
                    max={VRISING_START_LIMITS.maxUsers.max}
                    step={1}
                    value={config.maxUsers}
                    aria-label={t.fields.maxUsers.label}
                    aria-describedby="vrising-start-max-users-hint"
                    onChange={(event) => updateConfig('maxUsers', Number(event.target.value))}
                    className="w-full"
                  />
                  <div className="w-20 shrink-0">
                    <NumberInput
                      id="vrising-start-max-users"
                      value={config.maxUsers}
                      min={VRISING_START_LIMITS.maxUsers.min}
                      max={VRISING_START_LIMITS.maxUsers.max}
                      describedBy="vrising-start-max-users-hint"
                      onChange={(value) => updateConfig('maxUsers', value)}
                    />
                  </div>
                </div>
                <p
                  id="vrising-start-max-users-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.maxUsers.hint}
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-white/[0.10] bg-[#16181d] p-4 text-xs leading-relaxed text-gray-400">
                <p>{t.notices.precedence}</p>
                <p>{t.notices.rcon}</p>
                <p>{t.notices.platform}</p>
                <p>{t.notices.dockerPassword}</p>
              </div>
            </div>
          </section>

          <section aria-labelledby="vrising-start-runtime-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="vrising-start-runtime-heading" className={sectionHeadingClassName}>
                {t.sections.runtime}
              </h2>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <ToggleCard
                id="vrising-start-auto-update"
                label={t.fields.autoUpdate.label}
                hint={t.fields.autoUpdate.hint}
                checked={config.autoUpdate}
                onToggle={() => updateConfig('autoUpdate', !config.autoUpdate)}
              />
              <ToggleCard
                id="vrising-start-restart"
                label={t.fields.restartOnCrash.label}
                hint={t.fields.restartOnCrash.hint}
                checked={config.restartOnCrash}
                onToggle={() => updateConfig('restartOnCrash', !config.restartOnCrash)}
              />
            </div>
          </section>

          <section aria-labelledby="vrising-start-docker-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
              <h2 id="vrising-start-docker-heading" className={sectionHeadingClassName}>
                {t.sections.docker}
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="vrising-start-memory"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.memoryLimit.label}
                </label>
                <input
                  id="vrising-start-memory"
                  type="text"
                  value={config.memoryLimit}
                  placeholder={t.fields.memoryLimit.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="vrising-start-memory-hint"
                  onChange={(event) => updateConfig('memoryLimit', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="vrising-start-memory-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.memoryLimit.hint}
                </p>
              </div>

              <div>
                <label
                  htmlFor="vrising-start-timezone"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.timezone.label}
                </label>
                <input
                  id="vrising-start-timezone"
                  type="text"
                  value={config.timezone}
                  placeholder={t.fields.timezone.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="vrising-start-timezone-hint"
                  onChange={(event) => updateConfig('timezone', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="vrising-start-timezone-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.timezone.hint}
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="vrising-start-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="vrising-start-output-heading"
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
