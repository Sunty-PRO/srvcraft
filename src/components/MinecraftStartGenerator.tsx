import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAX_RAM_GB,
  MIN_RAM_GB,
  PAPER_BRANCHES,
  PAPER_BRANCH_JAVA,
  START_CONFIG_DEFAULTS,
  decodeStartConfigFromQuery,
  encodeStartConfigToQuery,
  generateDockerCompose,
  generateJvmScript,
  type DockerServerType,
  type PaperBranch,
  type StartConfig,
  type StartOs,
} from '../utils/minecraftStartGen';
import { trackGoal } from '../utils/analytics';
import type { Lang } from '../i18n';
import FirewallPortLink from './FirewallPortLink';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';

export interface MinecraftStartGeneratorTranslations {
  title: string;
  description: string;
  tabs: {
    jvm: string;
    docker: string;
  };
  ram: {
    label: string;
    unit: string;
  };
  paperBranch: {
    label: string;
    modern: string;
    legacy: string;
    modernHint: string;
    legacyHint: string;
  };
  aikar: {
    label: string;
    hint: string;
  };
  jvm: {
    osLabel: string;
    linux: string;
    windows: string;
    jarLabel: string;
    jarPlaceholder: string;
    noguiLabel: string;
    noguiHint: string;
  };
  docker: {
    serverTypeLabel: string;
    vanilla: string;
    paper: string;
    fabric: string;
    forge: string;
    versionLabel: string;
    versionPlaceholder: string;
    versionHint: string;
    portLabel: string;
    portHint: string;
  };
  preview: {
    title: string;
  };
  ui: {
    copy: string;
    copied: string;
    download: string;
    shareLink: string;
    linkCopied: string;
    reset: string;
    copyFailed: string;
    linkCopyFailed: string;
  };
}

export interface MinecraftStartGeneratorProps {
  lang: Lang;
  translations: MinecraftStartGeneratorTranslations;
}

type ActionStatus = 'copied' | 'linkCopied' | 'copyError' | 'linkError' | null;

const STATUS_DURATION_MS = 2000;

const SERVER_TYPE_OPTIONS: DockerServerType[] = ['VANILLA', 'PAPER', 'FABRIC', 'FORGE'];
const OS_OPTIONS: StartOs[] = ['linux', 'windows'];

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15]';

const iconButtonClassName =
  'inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.10] bg-[#272b34] text-gray-300 transition-colors hover:border-white/[0.18] hover:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none';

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

function ShareIcon() {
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
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function ResetIcon() {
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
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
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

function PortInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: number;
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
      onChange(Math.min(65535, Math.max(1, Math.round(parsed))));
    }
  };

  const handleBlur = () => {
    if (draft.trim() === '' || !Number.isFinite(Number(draft))) {
      setDraft(String(value));
      return;
    }
    const next = Math.min(65535, Math.max(1, Math.round(Number(draft))));
    onChange(next);
    setDraft(String(next));
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={1}
      max={65535}
      step={1}
      value={draft}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      className={`${fieldControlClassName} font-mono tabular-nums sm:w-40`}
    />
  );
}

export default function MinecraftStartGenerator({ lang, translations }: MinecraftStartGeneratorProps) {
  const t = translations;
  const ui = t.ui;
  const toolUrl = useCanonicalToolUrl();

  const [config, setConfig] = useState<StartConfig>(() => ({ ...START_CONFIG_DEFAULTS }));
  const [status, setStatus] = useState<ActionStatus>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setConfig(decodeStartConfigFromQuery(window.location.search));
  }, []);

  useEffect(() => {
    return () => {
      if (statusTimer.current !== null) clearTimeout(statusTimer.current);
    };
  }, []);

  const clearStatus = useCallback(() => {
    if (statusTimer.current !== null) {
      clearTimeout(statusTimer.current);
      statusTimer.current = null;
    }
    setStatus(null);
  }, []);

  const flashStatus = useCallback((next: Exclude<ActionStatus, null>) => {
    setStatus(next);
    if (statusTimer.current !== null) clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => {
      setStatus(null);
      statusTimer.current = null;
    }, STATUS_DURATION_MS);
  }, []);

  const updateConfig = <K extends keyof StartConfig>(key: K, value: StartConfig[K]) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const isDocker = config.mode === 'docker';

  const output = useMemo(
    () =>
      isDocker
        ? generateDockerCompose(config, toolUrl)
        : generateJvmScript(config, toolUrl),
    [config, isDocker, toolUrl],
  );

  const outputFilename = isDocker
    ? 'docker-compose.yml'
    : config.os === 'windows'
      ? 'start.bat'
      : 'start.sh';

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(output);
    flashStatus(succeeded ? 'copied' : 'copyError');
    if (succeeded) {
      trackGoal('start_script_copy');
      trackGoal('tool_copy', { tool: 'minecraft-start-script' });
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
    trackGoal('start_script_download');
    trackGoal('tool_download', { tool: 'minecraft-start-script' });
  };

  const handleShare = async () => {
    const query = encodeStartConfigToQuery(config);
    const shareUrl = `${window.location.origin}${window.location.pathname}${query ? `?${query}` : ''}`;
    const succeeded = await copyTextToClipboard(shareUrl);
    flashStatus(succeeded ? 'linkCopied' : 'linkError');
    if (succeeded) trackGoal('start_script_share');
  };

  const handleReset = () => {
    clearStatus();
    setConfig({ ...START_CONFIG_DEFAULTS });

    if (typeof window !== 'undefined' && window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const copyLabel =
    status === 'copied' ? ui.copied : status === 'copyError' ? ui.copyFailed : ui.copy;
  const shareLabel =
    status === 'linkCopied'
      ? ui.linkCopied
      : status === 'linkError'
        ? ui.linkCopyFailed
        : ui.shareLink;
  const statusText =
    status === 'copied'
      ? ui.copied
      : status === 'linkCopied'
        ? ui.linkCopied
        : status === 'copyError'
          ? ui.copyFailed
          : status === 'linkError'
            ? ui.linkCopyFailed
            : '';

  const serverTypeLabels: Record<DockerServerType, string> = {
    VANILLA: t.docker.vanilla,
    PAPER: t.docker.paper,
    FABRIC: t.docker.fabric,
    FORGE: t.docker.forge,
  };

  const osLabels: Record<StartOs, string> = {
    linux: t.jvm.linux,
    windows: t.jvm.windows,
  };

  const paperBranchLabels: Record<PaperBranch, string> = {
    modern: t.paperBranch.modern,
    legacy: t.paperBranch.legacy,
  };

  const paperBranchHints: Record<PaperBranch, string> = {
    modern: t.paperBranch.modernHint,
    legacy: t.paperBranch.legacyHint,
  };

  const tabClassName = (active: boolean): string =>
    [
      'flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
      active
        ? 'border-emerald-400/50 bg-[#272b34] text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
        : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/50 hover:text-gray-100',
    ].join(' ');

  const optionClassName = (active: boolean): string =>
    [
      'rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 motion-reduce:transition-none',
      active
        ? 'border-emerald-400/50 bg-[#272b34] text-emerald-300'
        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:text-gray-100',
    ].join(' ');

  return (
    <div className="mx-auto max-w-4xl">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label={t.title}
            className="flex gap-1 rounded-xl border border-white/[0.10] bg-[#16181d] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isDocker}
              onClick={() => updateConfig('mode', 'jvm')}
              className={tabClassName(!isDocker)}
            >
              {t.tabs.jvm}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isDocker}
              onClick={() => updateConfig('mode', 'docker')}
              className={tabClassName(isDocker)}
            >
              {t.tabs.docker}
            </button>
          </div>

          <section className="space-y-6 rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="mc-start-ram" className="text-sm font-medium text-gray-300">
                  {t.ram.label}
                </label>
                <output
                  htmlFor="mc-start-ram"
                  className="min-w-20 rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums text-emerald-300"
                >
                  {config.ramGb} {t.ram.unit}
                </output>
              </div>
              <input
                id="mc-start-ram"
                type="range"
                min={MIN_RAM_GB}
                max={MAX_RAM_GB}
                step={1}
                value={config.ramGb}
                onChange={(event) => updateConfig('ramGb', Number(event.target.value))}
                className="mt-3 w-full"
              />
              <div className="mt-1 flex justify-between font-mono text-xs tabular-nums text-gray-500">
                <span>{MIN_RAM_GB}</span>
                <span>{MAX_RAM_GB}</span>
              </div>
            </div>

            {(!isDocker || config.serverType === 'PAPER') && (
              <fieldset className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                <legend className="text-sm font-semibold text-gray-100">
                  {t.paperBranch.label}
                </legend>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PAPER_BRANCHES.map((option) => {
                    const active = config.paperBranch === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateConfig('paperBranch', option)}
                        className={optionClassName(active)}
                      >
                        {paperBranchLabels[option]}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-gray-400">
                  {paperBranchHints[config.paperBranch]}
                </p>
                <p className="mt-1.5 font-mono text-[11px] tabular-nums text-emerald-300">
                  Java {PAPER_BRANCH_JAVA[config.paperBranch]}
                </p>
              </fieldset>
            )}

            <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <label
                    htmlFor="mc-start-aikar"
                    className="cursor-pointer text-sm font-semibold text-gray-100"
                  >
                    {t.aikar.label}
                  </label>
                  <p
                    id="mc-start-aikar-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.aikar.hint}
                  </p>
                </div>
                <ToggleSwitch
                  id="mc-start-aikar"
                  checked={config.useAikar}
                  describedBy="mc-start-aikar-hint"
                  onToggle={() => updateConfig('useAikar', !config.useAikar)}
                />
              </div>
            </div>

            {!isDocker && (
              <div className="space-y-5 border-t border-white/[0.10] pt-5">
                <fieldset>
                  <legend className="text-sm font-medium text-gray-300">{t.jvm.osLabel}</legend>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {OS_OPTIONS.map((option) => {
                      const active = config.os === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={active}
                          onClick={() => updateConfig('os', option)}
                          className={optionClassName(active)}
                        >
                          {osLabels[option]}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor="mc-start-jar"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.jvm.jarLabel}
                  </label>
                  <input
                    id="mc-start-jar"
                    type="text"
                    value={config.jarFile}
                    placeholder={t.jvm.jarPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('jarFile', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono sm:w-64`}
                  />
                </div>

                <div className="rounded-lg border border-white/[0.10] bg-[#16181d] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <label
                        htmlFor="mc-start-nogui"
                        className="cursor-pointer font-mono text-sm font-semibold tabular-nums text-gray-100"
                      >
                        {t.jvm.noguiLabel}
                      </label>
                      <p
                        id="mc-start-nogui-hint"
                        className="mt-1.5 text-xs leading-relaxed text-gray-400"
                      >
                        {t.jvm.noguiHint}
                      </p>
                    </div>
                    <ToggleSwitch
                      id="mc-start-nogui"
                      checked={config.noGui}
                      describedBy="mc-start-nogui-hint"
                      onToggle={() => updateConfig('noGui', !config.noGui)}
                    />
                  </div>
                </div>
              </div>
            )}

            {isDocker && (
              <div className="space-y-5 border-t border-white/[0.10] pt-5">
                <fieldset>
                  <legend className="text-sm font-medium text-gray-300">
                    {t.docker.serverTypeLabel}
                  </legend>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {SERVER_TYPE_OPTIONS.map((option) => {
                      const active = config.serverType === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={active}
                          onClick={() => updateConfig('serverType', option)}
                          className={optionClassName(active)}
                        >
                          {serverTypeLabels[option]}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor="mc-start-version"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.docker.versionLabel}
                  </label>
                  <input
                    id="mc-start-version"
                    type="text"
                    value={config.mcVersion}
                    placeholder={t.docker.versionPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('mcVersion', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono sm:w-48`}
                  />
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                    {t.docker.versionHint}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="mc-start-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.docker.portLabel}
                  </label>
                  <div className="mt-2">
                    <PortInput
                      id="mc-start-port"
                      value={config.port}
                      onChange={(port) => updateConfig('port', port)}
                    />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                    {t.docker.portHint}
                  </p>
                </div>
              </div>
            )}
            <FirewallPortLink lang={lang} gameSlug="minecraft" />
          </section>
        </div>

        <aside
          aria-labelledby="mc-start-preview-title"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="mc-start-preview-title"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            {t.preview.title}
          </h2>

          <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#1a1d24] px-4 py-2.5">
              <code className="min-w-0 truncate font-mono text-xs text-gray-400">
                {outputFilename}
              </code>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copyLabel}
                  title={copyLabel}
                  className={`${iconButtonClassName} ${status === 'copied' ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300' : ''}`}
                >
                  {status === 'copied' ? <CheckIcon /> : <CopyIcon />}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  aria-label={ui.download}
                  title={ui.download}
                  className={iconButtonClassName}
                >
                  <DownloadIcon />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={shareLabel}
                  title={shareLabel}
                  className={`${iconButtonClassName} ${status === 'linkCopied' ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300' : ''}`}
                >
                  {status === 'linkCopied' ? <CheckIcon /> : <ShareIcon />}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label={ui.reset}
                  title={ui.reset}
                  className={iconButtonClassName}
                >
                  <ResetIcon />
                </button>
              </div>
            </div>

            <pre className="max-h-[26rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:max-h-[32rem] sm:text-sm">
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
