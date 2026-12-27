import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import FirewallPortLink from './FirewallPortLink';
import {
  KENSHI_START_LIMITS,
  buildKenshiStartToolUrl,
  generateKenshiDockerCompose,
  generateKenshiLinuxScript,
  generateKenshiWindowsScript,
  getDefaultKenshiStartConfig,
  type KenshiStartConfig,
  type KenshiStartFormat,
} from '../utils/kenshiStartGenerator';
import type { KenshiPlayerMode } from '../utils/kenshiConfigGenerator';

export interface KenshiStartGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['kenshiStartGenerator'];
}

type CopyStatus = 'copied' | 'error' | null;

const OUTPUT_FORMATS: readonly KenshiStartFormat[] = ['docker', 'windows', 'linux'];
const STATUS_DURATION_MS = 2000;

const OUTPUT_FILENAMES: Record<KenshiStartFormat, string> = {
  docker: 'docker-compose.yml',
  windows: 'start_server.bat',
  linux: 'start_server.sh',
};

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 motion-reduce:transition-none';

const sectionCardClassName =
  'rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6';

const sectionHeadingClassName = 'text-xs font-semibold uppercase tracking-wide text-amber-300';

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
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        checked ? 'bg-amber-400' : 'bg-[#272b34]',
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

export default function KenshiStartGenerator({
  lang,
  translations,
}: KenshiStartGeneratorProps) {
  const t = translations;
  const [config, setConfig] = useState<KenshiStartConfig>(() =>
    getDefaultKenshiStartConfig(lang),
  );
  const [format, setFormat] = useState<KenshiStartFormat>('docker');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateConfig = <K extends keyof KenshiStartConfig>(
    key: K,
    value: KenshiStartConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const toolUrl = buildKenshiStartToolUrl(lang);
  const output = useMemo(() => {
    if (format === 'windows') return generateKenshiWindowsScript(config, lang, toolUrl);
    if (format === 'linux') return generateKenshiLinuxScript(config, lang, toolUrl);
    return generateKenshiDockerCompose(config, lang, toolUrl);
  }, [config, format, lang, toolUrl]);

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
      trackGoal('tool_copy', { tool: 'kenshi-start-script-generator', format });
    }
  };

  const handleDownload = () => {
    const filename = OUTPUT_FILENAMES[format];
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: 'kenshi-start-script-generator', format });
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
      'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 motion-reduce:transition-none',
      active
        ? 'border-amber-300/50 bg-amber-300/10 text-amber-300'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
    ].join(' ');

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-start">
        <div className="space-y-4">
          <section aria-labelledby="kenshi-start-server-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-start-server-heading" className={sectionHeadingClassName}>
                {t.sections.server}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="kenshi-start-server-name"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.serverName.label}
                  </label>
                  <input
                    id="kenshi-start-server-name"
                    type="text"
                    value={config.serverName}
                    placeholder={t.fields.serverName.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="kenshi-start-server-name-hint"
                    onChange={(event) => updateConfig('serverName', event.target.value)}
                    className={`mt-2 ${fieldControlClassName}`}
                  />
                  <p
                    id="kenshi-start-server-name-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.serverName.hint}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="kenshi-start-player-mode"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.playerMode.label}
                  </label>
                  <select
                    id="kenshi-start-player-mode"
                    value={config.playerMode}
                    aria-describedby="kenshi-start-player-mode-hint"
                    onChange={(event) =>
                      updateConfig('playerMode', event.target.value as KenshiPlayerMode)
                    }
                    className={`mt-2 ${fieldControlClassName}`}
                  >
                    <option value="clans" className="bg-[#1e2128] text-gray-100">
                      {t.fields.playerMode.options.clans}
                    </option>
                    <option value="coop" className="bg-[#1e2128] text-gray-100">
                      {t.fields.playerMode.options.coop}
                    </option>
                  </select>
                  <p
                    id="kenshi-start-player-mode-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.playerMode.hint}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="kenshi-start-game-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.gamePort.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="kenshi-start-game-port"
                      value={config.gamePort}
                      min={KENSHI_START_LIMITS.port.min}
                      max={KENSHI_START_LIMITS.port.max}
                      describedBy="kenshi-start-game-port-hint"
                      onChange={(value) => updateConfig('gamePort', value)}
                    />
                  </div>
                  <p
                    id="kenshi-start-game-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.gamePort.hint}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="kenshi-start-rcon-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.rconPort.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="kenshi-start-rcon-port"
                      value={config.rconPort}
                      min={KENSHI_START_LIMITS.optionalPort.min}
                      max={KENSHI_START_LIMITS.optionalPort.max}
                      describedBy="kenshi-start-rcon-port-hint"
                      onChange={(value) => updateConfig('rconPort', value)}
                    />
                  </div>
                  <p
                    id="kenshi-start-rcon-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.rconPort.hint}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="kenshi-start-admin-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.adminPort.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="kenshi-start-admin-port"
                      value={config.adminPort}
                      min={KENSHI_START_LIMITS.optionalPort.min}
                      max={KENSHI_START_LIMITS.optionalPort.max}
                      describedBy="kenshi-start-admin-port-hint"
                      onChange={(value) => updateConfig('adminPort', value)}
                    />
                  </div>
                  <p
                    id="kenshi-start-admin-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.adminPort.hint}
                  </p>
                </div>
              </div>

              <FirewallPortLink lang={lang} gameSlug="kenshi" />

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="kenshi-start-max-players"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.maxPlayers.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="kenshi-start-max-players"
                      value={config.maxPlayers}
                      min={KENSHI_START_LIMITS.maxPlayers.min}
                      max={KENSHI_START_LIMITS.maxPlayers.max}
                      describedBy="kenshi-start-max-players-hint"
                      onChange={(value) => updateConfig('maxPlayers', value)}
                    />
                  </div>
                  <p
                    id="kenshi-start-max-players-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.maxPlayers.hint}
                  </p>
                </div>

                <ToggleCard
                  id="kenshi-start-public"
                  label={t.fields.public.label}
                  hint={t.fields.public.hint}
                  checked={config.public}
                  onToggle={() => updateConfig('public', !config.public)}
                />
              </div>
            </div>
          </section>

          <section aria-labelledby="kenshi-start-runtime-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-start-runtime-heading" className={sectionHeadingClassName}>
                {t.sections.runtime}
              </h2>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <ToggleCard
                id="kenshi-start-auto-update"
                label={t.fields.autoUpdate.label}
                hint={t.fields.autoUpdate.hint}
                checked={config.autoUpdate}
                onToggle={() => updateConfig('autoUpdate', !config.autoUpdate)}
              />
              <ToggleCard
                id="kenshi-start-restart"
                label={t.fields.restartOnCrash.label}
                hint={t.fields.restartOnCrash.hint}
                checked={config.restartOnCrash}
                onToggle={() => updateConfig('restartOnCrash', !config.restartOnCrash)}
              />
            </div>
          </section>

          <section aria-labelledby="kenshi-start-docker-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-start-docker-heading" className={sectionHeadingClassName}>
                {t.sections.docker}
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="kenshi-start-memory"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.memoryLimit.label}
                </label>
                <input
                  id="kenshi-start-memory"
                  type="text"
                  value={config.memoryLimit}
                  placeholder={t.fields.memoryLimit.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="kenshi-start-memory-hint"
                  onChange={(event) => updateConfig('memoryLimit', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="kenshi-start-memory-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.memoryLimit.hint}
                </p>
              </div>

              <div>
                <label
                  htmlFor="kenshi-start-timezone"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.timezone.label}
                </label>
                <input
                  id="kenshi-start-timezone"
                  type="text"
                  value={config.timezone}
                  placeholder={t.fields.timezone.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="kenshi-start-timezone-hint"
                  onChange={(event) => updateConfig('timezone', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="kenshi-start-timezone-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.timezone.hint}
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="kenshi-start-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="kenshi-start-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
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
                      ? 'border-amber-300/50 bg-amber-300/10 text-amber-300'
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

            <div className="border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <code className="font-mono text-[11px] text-gray-500">
                {OUTPUT_FILENAMES[format]}
              </code>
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
