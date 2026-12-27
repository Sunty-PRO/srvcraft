import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  PALWORLD_ADMIN_ACTIONS,
  PALWORLD_CONNECTION_DEFAULTS,
  generatePalworldArrcron,
  generatePalworldCurl,
  generatePalworldPowerShell,
  getPalworldRconCommand,
  palworldActionNeedsMessage,
  palworldActionNeedsParams,
  palworldActionNeedsUserId,
  type PalworldActionParams,
  type PalworldAdminAction,
  type PalworldConnectionSettings,
} from '../utils/palworldRconRestBuilder';

export interface PalworldRconRestBuilderProps {
  lang: 'en' | 'ru';
  translations: Translations['palworldRconRestBuilder'];
}

type OutputTab = 'curl' | 'rcon' | 'powershell';
type CopyStatus = 'copied' | 'error' | null;

const OUTPUT_TABS: readonly OutputTab[] = ['curl', 'rcon', 'powershell'];
const STATUS_DURATION_MS = 2000;
const WAIT_TIME_MIN = 0;
const WAIT_TIME_MAX = 86400;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15]';

const actionButtonClassName =
  'inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palworld/60 motion-reduce:transition-none';

const sectionCardClassName =
  'rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6';

const sectionHeadingClassName = 'text-xs font-semibold uppercase tracking-wide text-palworld';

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

function LockIcon() {
  return (
    <svg
      className="mt-0.5 h-3.5 w-3.5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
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

function NumberInput({
  id,
  value,
  min,
  max,
  describedBy,
  onChange,
  className,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
  describedBy?: string;
  onChange: (value: number) => void;
  className?: string;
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
      onChange(Math.round(parsed));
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
      className={`${fieldControlClassName} font-mono tabular-nums ${className ?? ''}`}
    />
  );
}

export default function PalworldRconRestBuilder({
  lang,
  translations,
}: PalworldRconRestBuilderProps) {
  const t = translations;

  const [connection, setConnection] = useState<PalworldConnectionSettings>(() => ({
    ...PALWORLD_CONNECTION_DEFAULTS,
  }));
  const [action, setAction] = useState<PalworldAdminAction>('info');
  const [params, setParams] = useState<PalworldActionParams>(() => ({
    message: t.defaults.message,
    waitTime: t.defaults.waitTime,
    userId: t.defaults.userId,
  }));
  const [tab, setTab] = useState<OutputTab>('curl');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateConnection = <K extends keyof PalworldConnectionSettings>(
    key: K,
    value: PalworldConnectionSettings[K],
  ) => {
    setConnection((previous) => ({ ...previous, [key]: value }));
  };

  const updateParams = <K extends keyof PalworldActionParams>(
    key: K,
    value: PalworldActionParams[K],
  ) => {
    setParams((previous) => ({ ...previous, [key]: value }));
  };

  const curlOutput = useMemo(
    () => generatePalworldCurl(connection, action, params),
    [connection, action, params],
  );
  const powerShellOutput = useMemo(
    () => generatePalworldPowerShell(connection, action, params),
    [connection, action, params],
  );
  const rconCommand = useMemo(() => getPalworldRconCommand(action, params), [action, params]);
  const arrconLine = useMemo(
    () => generatePalworldArrcron(connection, action, params),
    [connection, action, params],
  );

  const rconOutput =
    rconCommand !== null && arrconLine !== null
      ? `# ${t.output.rconComment}\n# ${t.output.rconDeprecated}\n${rconCommand}\n\n${arrconLine}`
      : t.output.rconUnavailable;

  const output =
    tab === 'curl' ? curlOutput : tab === 'rcon' ? rconOutput : powerShellOutput;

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
    if (succeeded) trackGoal('tool_copy', { tool: 'palworld-rcon-rest-builder' });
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

  const needsParams = palworldActionNeedsParams(action);
  const needsMessage = palworldActionNeedsMessage(action);
  const needsUserId = palworldActionNeedsUserId(action);

  return (
    <div lang={lang} className="w-full">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <div className="space-y-4">
          <section
            aria-labelledby="palworld-builder-connection-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
              <h2
                id="palworld-builder-connection-heading"
                className={sectionHeadingClassName}
              >
                {t.sections.connection}
              </h2>
            </div>

            <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/[0.06] px-3 py-2.5 text-xs leading-relaxed text-amber-100">
              <LockIcon />
              <span>{t.connection.rconDeprecatedNotice}</span>
            </p>

            <p className="mt-3 flex items-start gap-2 rounded-lg border border-palworld/25 bg-palworld/[0.06] px-3 py-2.5 text-xs leading-relaxed text-sky-200/90">
              <LockIcon />
              <span>{t.connection.privacyNote}</span>
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="palworld-builder-host"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.connection.host}
                </label>
                <input
                  id="palworld-builder-host"
                  type="text"
                  value={connection.host}
                  placeholder={t.connection.hostPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => updateConnection('host', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
              </div>

              <div>
                <label
                  htmlFor="palworld-builder-rest-port"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.connection.restPort}
                </label>
                <div className="mt-2">
                  <NumberInput
                    id="palworld-builder-rest-port"
                    value={connection.restPort}
                    min={1}
                    max={65535}
                    describedBy="palworld-builder-rest-port-hint"
                    onChange={(value) => updateConnection('restPort', value)}
                  />
                </div>
                <p
                  id="palworld-builder-rest-port-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.connection.restPortHint}
                </p>
              </div>

              <div>
                <label
                  htmlFor="palworld-builder-rcon-port"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.connection.rconPort}
                </label>
                <div className="mt-2">
                  <NumberInput
                    id="palworld-builder-rcon-port"
                    value={connection.rconPort}
                    min={1}
                    max={65535}
                    describedBy="palworld-builder-rcon-port-hint"
                    onChange={(value) => updateConnection('rconPort', value)}
                  />
                </div>
                <p
                  id="palworld-builder-rcon-port-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.connection.rconPortHint}
                </p>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="palworld-builder-admin-password"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.connection.adminPassword}
                </label>
                <input
                  id="palworld-builder-admin-password"
                  type="text"
                  value={connection.adminPassword}
                  placeholder={t.connection.adminPasswordPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="palworld-builder-admin-password-hint"
                  onChange={(event) => updateConnection('adminPassword', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="palworld-builder-admin-password-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.connection.adminPasswordHint}
                </p>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="palworld-builder-action-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
              <h2 id="palworld-builder-action-heading" className={sectionHeadingClassName}>
                {t.sections.action}
              </h2>
            </div>

            <div
              role="group"
              aria-labelledby="palworld-builder-action-heading"
              className="mt-5 grid gap-2 sm:grid-cols-2"
            >
              {PALWORLD_ADMIN_ACTIONS.map((option) => {
                const active = action === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAction(option)}
                    className={[
                      'flex flex-col items-start gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palworld/60 motion-reduce:transition-none',
                      active
                        ? 'border-palworld/50 bg-palworld/10 text-palworld'
                        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                    ].join(' ')}
                  >
                    <span className="text-sm font-medium">{t.actions[option]}</span>
                    <span className="font-mono text-[10px] tabular-nums text-gray-500">
                      {t.actionHints[option]}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="palworld-builder-params-heading"
            className={sectionCardClassName}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
                <h2 id="palworld-builder-params-heading" className={sectionHeadingClassName}>
                  {t.sections.parameters}
                </h2>
              </div>
              <span className="inline-flex items-center rounded-md border border-palworld/30 bg-palworld/10 px-2.5 py-1 text-[11px] font-medium text-palworld">
                {t.actions[action]}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {!needsParams && (
                <p className="rounded-lg border border-white/[0.10] bg-[#16181d] px-3 py-2.5 text-xs leading-relaxed text-gray-400">
                  {t.params.noParams}
                </p>
              )}

              {needsUserId && (
                <div>
                  <label
                    htmlFor="palworld-builder-user-id"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.params.userId}
                  </label>
                  <input
                    id="palworld-builder-user-id"
                    type="text"
                    value={params.userId}
                    placeholder={t.params.userIdPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="palworld-builder-user-id-hint"
                    onChange={(event) => updateParams('userId', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="palworld-builder-user-id-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.params.userIdHint}
                  </p>
                </div>
              )}

              {action === 'shutdown' && (
                <div>
                  <label
                    htmlFor="palworld-builder-wait-time"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.params.waitTime}
                  </label>
                  <div className="mt-2 max-w-48">
                    <NumberInput
                      id="palworld-builder-wait-time"
                      value={params.waitTime}
                      min={WAIT_TIME_MIN}
                      max={WAIT_TIME_MAX}
                      describedBy="palworld-builder-wait-time-hint"
                      onChange={(value) => updateParams('waitTime', value)}
                    />
                  </div>
                  <p
                    id="palworld-builder-wait-time-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.params.waitTimeHint}
                  </p>
                </div>
              )}

              {needsMessage && (
                <div>
                  <label
                    htmlFor="palworld-builder-message"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.params.message}
                  </label>
                  <input
                    id="palworld-builder-message"
                    type="text"
                    value={params.message}
                    placeholder={t.params.messagePlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateParams('message', event.target.value)}
                    className={`mt-2 ${fieldControlClassName}`}
                  />
                </div>
              )}
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="palworld-builder-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="palworld-builder-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
            {t.output.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <div role="tablist" aria-label={t.output.title} className="flex flex-wrap gap-1">
                {OUTPUT_TABS.map((option) => (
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
              </div>
            </div>

            <pre className="max-h-[28rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-[13px]">
              <code>{output}</code>
            </pre>

            <p className="border-t border-white/[0.08] bg-[#1a1d24] px-4 py-2.5 text-[11px] leading-relaxed text-gray-400">
              {t.output.hints[tab]}
            </p>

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
