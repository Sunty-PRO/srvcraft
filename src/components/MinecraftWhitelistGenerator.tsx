import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  UUID_LOOKUP_MAX,
  buildOpsJson,
  buildWhitelistJson,
  generateOfflineUuid,
  isValidMinecraftUsername,
  parseUsernames,
} from '../utils/minecraftUuid';
import { trackGoal } from '../utils/analytics';

export interface WhitelistGeneratorTranslations {
  title: string;
  description: string;
  fileTabs: {
    label: string;
    whitelist: string;
    ops: string;
    whitelistHint: string;
    opsHint: string;
  };
  mode: {
    label: string;
    online: string;
    offline: string;
    onlineHint: string;
    offlineHint: string;
  };
  input: {
    label: string;
    placeholder: string;
    hint: string;
    example: string;
    clear: string;
  };
  op: {
    label: string;
    levelLabel: string;
    bypassLabel: string;
    bypassHint: string;
    levels: Record<'1' | '2' | '3' | '4', string>;
  };
  actions: {
    generate: string;
    lookup: string;
    loading: string;
  };
  errors: {
    empty: string;
    tooMany: string;
    rateLimit: string;
    network: string;
    server: string;
    ignored: string;
  };
  players: {
    title: string;
    empty: string;
    name: string;
    uuid: string;
    status: string;
    ok: string;
    notFound: string;
    missing: string;
  };
  output: {
    title: string;
    copy: string;
    copied: string;
    copyFailed: string;
    download: string;
    empty: string;
  };
}

export interface MinecraftWhitelistGeneratorProps {
  lang: 'en' | 'ru';
  translations: WhitelistGeneratorTranslations;
}

type FileType = 'whitelist' | 'ops';
type UuidMode = 'online' | 'offline';
type OpLevel = 1 | 2 | 3 | 4;
type CopyStatus = 'copied' | 'copyFailed' | null;

interface ResolvedPlayer {
  input: string;
  name: string;
  uuid: string | null;
  found: boolean;
}

interface UuidLookupResponse {
  results?: ResolvedPlayer[];
}

const FILE_TYPES: readonly FileType[] = ['whitelist', 'ops'];
const OP_LEVELS: readonly OpLevel[] = [1, 2, 3, 4];
const EXAMPLE_USERNAMES = 'Notch\njeb_\nDinnerbone';
const STATUS_DURATION_MS = 2000;

const labelClassName = 'text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500';

const subtleButtonClassName =
  'rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1 text-xs font-medium text-gray-300 transition-colors hover:border-white/[0.18] hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/[0.10] disabled:hover:text-gray-300 motion-reduce:transition-none';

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
      <path d="M4 19h16" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg
      className="h-4 w-4 animate-spin motion-reduce:animate-none"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 3a9 9 0 1 0 9 9" />
    </svg>
  );
}

export default function MinecraftWhitelistGenerator({
  lang,
  translations,
}: MinecraftWhitelistGeneratorProps) {
  const t = translations;
  const apiBase =
    import.meta.env.PUBLIC_API_URL ?? (import.meta.env.DEV ? 'http://localhost:3001' : '');

  const [fileType, setFileType] = useState<FileType>('whitelist');
  const [mode, setMode] = useState<UuidMode>('online');
  const [input, setInput] = useState('');
  const [opLevel, setOpLevel] = useState<OpLevel>(4);
  const [bypassPlayerLimit, setBypassPlayerLimit] = useState(false);

  const [resolved, setResolved] = useState<ResolvedPlayer[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);

  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);

  const clearCopyTimer = useCallback(() => {
    if (copyTimer.current !== null) {
      clearTimeout(copyTimer.current);
      copyTimer.current = null;
    }
  }, []);

  useEffect(() => () => clearCopyTimer(), [clearCopyTimer]);

  /** Invalidates any in-flight lookup and clears stale results/errors. */
  const resetResult = () => {
    requestIdRef.current += 1;
    setResolved(null);
    setLoading(false);
    setError(null);
    setNotice(null);
    setCopyStatus(null);
  };

  const handleInputChange = (value: string) => {
    setInput(value);
    resetResult();
  };

  const handleModeChange = (nextMode: UuidMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    resetResult();
  };

  const handleFileTypeChange = (nextType: FileType) => {
    if (nextType === fileType) return;
    setFileType(nextType);
    clearCopyTimer();
    setCopyStatus(null);
  };

  const handleExample = () => {
    setInput(EXAMPLE_USERNAMES);
    resetResult();
  };

  const handleClear = () => {
    setInput('');
    resetResult();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const entries = parseUsernames(input);
    if (entries.length === 0) {
      resetResult();
      setError(t.errors.empty);
      return;
    }

    const seen = new Set<string>();
    const valid: string[] = [];
    let skipped = 0;

    for (const entry of entries) {
      if (!isValidMinecraftUsername(entry)) {
        skipped += 1;
        continue;
      }
      const key = entry.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      valid.push(entry);
    }

    if (valid.length === 0) {
      resetResult();
      setError(t.errors.empty);
      return;
    }

    if (valid.length > UUID_LOOKUP_MAX) {
      resetResult();
      setError(t.errors.tooMany);
      setNotice(skipped > 0 ? t.errors.ignored : null);
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setError(null);
    setNotice(skipped > 0 ? t.errors.ignored : null);
    setCopyStatus(null);

    if (mode === 'offline') {
      trackGoal('uuid_lookup', { mode: 'offline' });
      setLoading(false);
      setResolved(
        valid.map((name) => ({
          input: name,
          name,
          uuid: generateOfflineUuid(name),
          found: true,
        })),
      );
      return;
    }

    setLoading(true);
    trackGoal('uuid_lookup', { mode: 'online' });

    try {
      const response = await fetch(`${apiBase}/api/minecraft/uuids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: valid }),
      });

      if (requestIdRef.current !== requestId) return;

      if (response.status === 429) {
        setResolved(null);
        setError(t.errors.rateLimit);
        return;
      }

      if (!response.ok) {
        setResolved(null);
        setError(t.errors.server);
        return;
      }

      const data = (await response.json()) as UuidLookupResponse;
      if (requestIdRef.current !== requestId) return;

      if (!data || !Array.isArray(data.results)) {
        setResolved(null);
        setError(t.errors.server);
        return;
      }

      setResolved(
        data.results.map((entry) => {
          const uuid = typeof entry.uuid === 'string' ? entry.uuid : null;
          return {
            input: typeof entry.input === 'string' ? entry.input : '',
            name: typeof entry.name === 'string' && entry.name ? entry.name : String(entry.input ?? ''),
            uuid,
            found: Boolean(entry.found) && uuid !== null,
          };
        }),
      );
    } catch {
      if (requestIdRef.current !== requestId) return;
      setResolved(null);
      setError(t.errors.network);
    } finally {
      if (requestIdRef.current === requestId) setLoading(false);
    }
  };

  const exportable = useMemo(
    () =>
      resolved
        ? resolved.filter(
            (player): player is ResolvedPlayer & { uuid: string } =>
              player.found && player.uuid !== null,
          )
        : [],
    [resolved],
  );

  const fileName = fileType === 'whitelist' ? 'whitelist.json' : 'ops.json';

  const output = useMemo(() => {
    if (!resolved) return '';
    if (fileType === 'whitelist') {
      return buildWhitelistJson(exportable.map((player) => ({ uuid: player.uuid, name: player.name })));
    }
    return buildOpsJson(
      exportable.map((player) => ({
        uuid: player.uuid,
        name: player.name,
        level: opLevel,
        bypassesPlayerLimit: bypassPlayerLimit,
      })),
    );
  }, [resolved, exportable, fileType, opLevel, bypassPlayerLimit]);

  const hasNotFound = resolved?.some((player) => !player.found) ?? false;

  const handleCopy = async () => {
    if (!output) return;
    const succeeded = await copyTextToClipboard(output);
    clearCopyTimer();
    setCopyStatus(succeeded ? 'copied' : 'copyFailed');
    if (succeeded) {
      trackGoal('whitelist_copy', { file: fileName });
      trackGoal('tool_copy', { tool: 'minecraft-whitelist-generator', file: fileName });
    }
    copyTimer.current = setTimeout(() => {
      setCopyStatus(null);
      copyTimer.current = null;
    }, STATUS_DURATION_MS);
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    trackGoal('whitelist_download', { file: fileName });
    trackGoal('tool_download', { tool: 'minecraft-whitelist-generator', file: fileName });
  };

  const segmentedButtonClassName = (active: boolean): string =>
    [
      'rounded-md px-3 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none sm:text-xs',
      active
        ? 'bg-[#272b34] text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
        : 'text-gray-400 hover:text-gray-100',
    ].join(' ');

  const copyLabel =
    copyStatus === 'copied'
      ? t.output.copied
      : copyStatus === 'copyFailed'
        ? t.output.copyFailed
        : t.output.copy;
  const statusText = copyStatus === 'copied' ? t.output.copied : copyStatus === 'copyFailed' ? t.output.copyFailed : '';
  const levelDescription = t.op.levels[String(opLevel) as keyof WhitelistGeneratorTranslations['op']['levels']];

  return (
    <div lang={lang} className="mx-auto max-w-4xl">
      <div className="space-y-5">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-xl border border-white/[0.10] bg-panel p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
        >
          {/* File type segmented switch */}
          <div>
            <span id="wl-file-label" className={labelClassName}>
              {t.fileTabs.label}
            </span>
            <div
              role="tablist"
              aria-labelledby="wl-file-label"
              className="mt-2 inline-flex flex-wrap gap-1 rounded-lg border border-white/[0.10] bg-recessed p-0.5"
            >
              {FILE_TYPES.map((type) => {
                const active = fileType === type;
                const label = type === 'whitelist' ? t.fileTabs.whitelist : t.fileTabs.ops;
                return (
                  <button
                    key={type}
                    type="button"
                    role="tab"
                    id={`wl-file-tab-${type}`}
                    aria-selected={active}
                    aria-controls="wl-output-panel"
                    onClick={() => handleFileTypeChange(type)}
                    className={segmentedButtonClassName(active)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-gray-500">
              {fileType === 'whitelist' ? t.fileTabs.whitelistHint : t.fileTabs.opsHint}
            </p>
          </div>

          {/* UUID mode toggle */}
          <div>
            <span id="wl-mode-label" className={labelClassName}>
              {t.mode.label}
            </span>
            <div
              role="group"
              aria-labelledby="wl-mode-label"
              className="mt-2 grid w-full grid-cols-1 gap-1 rounded-lg border border-white/[0.10] bg-recessed p-0.5 sm:inline-grid sm:w-auto sm:grid-cols-2"
            >
              {(['online', 'offline'] as const).map((option) => {
                const active = mode === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleModeChange(option)}
                    className={segmentedButtonClassName(active)}
                  >
                    {option === 'online' ? t.mode.online : t.mode.offline}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-gray-500">
              {mode === 'online' ? t.mode.onlineHint : t.mode.offlineHint}
            </p>
          </div>

          {/* Player input */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="wl-usernames" className="text-sm font-medium text-gray-300">
                {t.input.label}
              </label>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={handleExample} className={subtleButtonClassName}>
                  {t.input.example}
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={input.length === 0}
                  className={subtleButtonClassName}
                >
                  {t.input.clear}
                </button>
              </div>
            </div>
            <textarea
              id="wl-usernames"
              name="usernames"
              value={input}
              onChange={(event) => handleInputChange(event.target.value)}
              placeholder={t.input.placeholder}
              rows={5}
              spellCheck={false}
              autoCapitalize="none"
              autoComplete="off"
              className="mt-2 w-full resize-y rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 font-mono text-sm leading-relaxed text-gray-100 transition-colors placeholder:text-gray-500 focus:border-emerald-400/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none"
            />
            <p className="mt-2 text-[11px] leading-relaxed text-gray-500">{t.input.hint}</p>
          </div>

          {/* OP settings (ops.json only) */}
          {fileType === 'ops' && (
            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-3 sm:p-4">
              <span id="wl-op-label" className={labelClassName}>
                {t.op.label}
              </span>

              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                <div>
                  <span id="wl-op-level-label" className="text-sm font-medium text-gray-300">
                    {t.op.levelLabel}
                  </span>
                  <div
                    role="group"
                    aria-labelledby="wl-op-level-label"
                    className="mt-2 inline-flex gap-1 rounded-lg border border-white/[0.10] bg-recessed p-0.5"
                  >
                    {OP_LEVELS.map((level) => {
                      const active = opLevel === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setOpLevel(level)}
                          className={[
                            'min-w-9 rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                            active
                              ? 'bg-[#272b34] text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                              : 'text-gray-400 hover:text-gray-100',
                          ].join(' ')}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:min-w-[13rem]">
                  <span id="wl-bypass-label" className="text-sm font-medium text-gray-300">
                    {t.op.bypassLabel}
                  </span>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={bypassPlayerLimit}
                      aria-labelledby="wl-bypass-label"
                      onClick={() => setBypassPlayerLimit((value) => !value)}
                      className={[
                        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
                        bypassPlayerLimit
                          ? 'border-emerald-400/50 bg-emerald-400/20'
                          : 'border-white/[0.14] bg-[#272b34]',
                      ].join(' ')}
                    >
                      <span
                        aria-hidden="true"
                        className={[
                          'inline-block h-4 w-4 rounded-full bg-gray-100 shadow-sm transition-transform motion-reduce:transform-none motion-reduce:transition-none',
                          bypassPlayerLimit ? 'translate-x-6' : 'translate-x-1',
                        ].join(' ')}
                      />
                    </button>
                    <span className="font-mono text-[11px] tabular-nums text-gray-400">
                      {bypassPlayerLimit ? 'true' : 'false'}
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-gray-400">{levelDescription}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-gray-500">{t.op.bypassHint}</p>
            </div>
          )}

          {/* Action button */}
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-gray-950 transition-colors hover:border-emerald-300/60 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1e2128] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
            >
              {loading && <SpinnerIcon />}
              {loading ? t.actions.loading : mode === 'offline' ? t.actions.generate : t.actions.lookup}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              aria-live="polite"
              className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300"
            >
              {error}
            </p>
          )}
          {notice && (
            <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
              {notice}
            </p>
          )}
        </form>

        {/* Resolved players list */}
        <section
          aria-labelledby="wl-players-title"
          className="rounded-xl border border-white/[0.10] bg-panel p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2
              id="wl-players-title"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-mc" aria-hidden="true" />
              {t.players.title}
            </h2>
            {resolved && (
              <span className="rounded-md border border-white/[0.10] bg-recessed px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] tabular-nums text-gray-500">
                {exportable.length}/{resolved.length}
              </span>
            )}
          </div>

          {resolved && resolved.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {resolved.map((player, index) => (
                <li
                  key={`${player.input}-${index}`}
                  className="flex flex-col gap-1.5 rounded-lg border border-white/[0.10] bg-recessed px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={[
                        'h-1.5 w-1.5 shrink-0 rounded-full',
                        player.found ? 'bg-mc' : 'bg-red-400',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-medium text-gray-100">{player.name}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <code className="break-all font-mono text-[11px] tabular-nums text-gray-400">
                      {player.uuid ?? '—'}
                    </code>
                    <span
                      className={[
                        'inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em]',
                        player.found
                          ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                          : 'border-red-400/40 bg-red-400/10 text-red-300',
                      ].join(' ')}
                    >
                      {player.found ? t.players.ok : t.players.notFound}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg border border-dashed border-white/[0.10] bg-recessed px-3 py-4 text-sm text-gray-500">
              {t.players.empty}
            </p>
          )}

          {hasNotFound && (
            <p className="mt-3 text-[11px] leading-relaxed text-gray-500">{t.players.missing}</p>
          )}
        </section>

        {/* Recessed terminal preview */}
        <section
          id="wl-output-panel"
          role="tabpanel"
          aria-labelledby={`wl-file-tab-${fileType}`}
          className="overflow-hidden rounded-xl border border-white/[0.10] bg-recessed shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
        >
          <h2 className="sr-only">{t.output.title}</h2>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#191c23] px-3 py-2.5 sm:px-4">
            <code className="font-mono text-xs font-medium text-gray-200">{fileName}</code>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!output}
                className={[
                  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none',
                  copyStatus === 'copied'
                    ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                    : 'border-white/[0.10] bg-[#272b34] text-gray-200 hover:border-white/[0.18] hover:text-gray-100',
                ].join(' ')}
              >
                {copyStatus === 'copied' ? <CheckIcon /> : <CopyIcon />}
                {copyLabel}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!output}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.10] bg-[#272b34] px-2.5 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-white/[0.18] hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/[0.10] disabled:hover:text-gray-200 motion-reduce:transition-none"
              >
                <DownloadIcon />
                {t.output.download}
              </button>
            </div>
          </div>

          {output ? (
            <pre className="max-h-[26rem] select-all overflow-auto whitespace-pre-wrap break-all p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-sm">
              <code>{output}</code>
            </pre>
          ) : (
            <p className="p-4 font-mono text-xs leading-relaxed text-gray-500 sm:text-sm">
              {t.output.empty}
            </p>
          )}

          <div className="flex flex-col gap-1 border-t border-white/[0.08] bg-[#1a1d24] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p className="text-[11px] leading-relaxed text-gray-500">
              {fileType === 'ops' ? levelDescription : t.fileTabs.whitelistHint}
            </p>
            <code className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-gray-600">
              UTF-8
            </code>
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            {statusText}
          </p>
        </section>
      </div>
    </div>
  );
}
