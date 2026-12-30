import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import FirewallPortLink from './FirewallPortLink';
import {
  KENSHI_DOCKER_TAGS,
  KENSHI_DOCKER_TRANSPORT_OPTIONS,
  KENSHI_RESTART_MODE_OPTIONS,
  KENSHI_WORLD_MODE_OPTIONS,
  KENSHI_START_LIMITS,
  buildKenshiStartToolUrl,
  generateKenshiDockerCompose,
  generateKenshiLinuxScript,
  generateKenshiWindowsScript,
  getDefaultKenshiStartConfig,
  type KenshiDockerTag,
  type KenshiDockerTransport,
  type KenshiRestartMode,
  type KenshiStartConfig,
  type KenshiStartFormat,
  type KenshiWorldMode,
} from '../utils/kenshiStartGenerator';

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
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 motion-reduce:transition-none';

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
  disabled = false,
  onToggle,
}: {
  id: string;
  checked: boolean;
  describedBy?: string;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onToggle}
      className={[
        'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        disabled ? 'cursor-not-allowed opacity-40' : '',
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
  disabled = false,
  onToggle,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={`rounded-lg border border-white/[0.10] bg-[#16181d] p-4 ${
        disabled ? 'opacity-70' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <label
            htmlFor={id}
            className={`block text-sm font-semibold text-gray-100 ${
              disabled ? 'cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            {label}
          </label>
          <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-gray-400">
            {hint}
          </p>
        </div>
        <ToggleSwitch
          id={id}
          checked={checked}
          disabled={disabled}
          describedBy={`${id}-hint`}
          onToggle={onToggle}
        />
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

function TextField({
  id,
  label,
  hint,
  value,
  placeholder,
  mono = false,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  placeholder?: string;
  mono?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-100">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        aria-describedby={`${id}-hint`}
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldControlClassName} ${mono ? 'font-mono' : ''}`}
      />
      <p id={`${id}-hint`} className="text-xs leading-relaxed text-gray-400">
        {hint}
      </p>
    </div>
  );
}

function NumberField({
  id,
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-100">
        {label}
      </label>
      <NumberInput
        id={id}
        value={value}
        min={min}
        max={max}
        describedBy={`${id}-hint`}
        onChange={onChange}
      />
      <p id={`${id}-hint`} className="text-xs leading-relaxed text-gray-400">
        {hint}
      </p>
    </div>
  );
}

function SelectField<T extends string>({
  id,
  label,
  hint,
  value,
  options,
  optionLabels,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: T;
  options: readonly T[];
  optionLabels: Record<string, string>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-100">
        {label}
      </label>
      <select
        id={id}
        value={value}
        aria-describedby={`${id}-hint`}
        onChange={(event) => onChange(event.target.value as T)}
        className={fieldControlClassName}
      >
        {options.map((option) => (
          <option key={option} value={option} className="bg-[#1e2128] text-gray-100">
            {optionLabels[option] ?? option}
          </option>
        ))}
      </select>
      <p id={`${id}-hint`} className="text-xs leading-relaxed text-gray-400">
        {hint}
      </p>
    </div>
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

  const updateDockerTransport = (value: KenshiDockerTransport) => {
    setConfig((previous) => ({
      ...previous,
      dockerTransport: value,
      publicOnCustomPort: value === 'udp' ? previous.publicOnCustomPort : false,
    }));
  };

  const updateHostGamePort = (value: number) => {
    setConfig((previous) => ({
      ...previous,
      hostGamePort: value,
      publicOnCustomPort: value === 27015 ? false : previous.publicOnCustomPort,
    }));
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

  const formatOptionClassName = (active: boolean): string =>
    [
      'flex min-w-0 flex-col items-start gap-1 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 motion-reduce:transition-none',
      active
        ? 'border-amber-300/50 bg-amber-300/10 text-gray-100'
        : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
    ].join(' ');

  const f = t.fields;
  const publicPortEligible =
    config.dockerTransport === 'udp' && config.hostGamePort !== 27015;

  return (
    <div lang={lang} className="w-full">
      <div className="space-y-6">
        <div className="rounded-xl border border-amber-300/25 bg-[#1e2128] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-5">
          <div className="flex items-start gap-3">
            <span
              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
              aria-hidden="true"
            />
            <p className="text-sm leading-relaxed text-gray-300">
              {t.configNotice.prefix}{' '}
              <a
                href={`/${lang}/kenshi/config-generator/`}
                className="font-medium text-amber-300 underline decoration-amber-300/30 underline-offset-4 transition-colors hover:text-amber-200 hover:decoration-amber-200/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 motion-reduce:transition-none"
              >
                {t.configNotice.linkLabel}
              </a>{' '}
              {t.configNotice.suffix}
            </p>
          </div>
        </div>

        <section aria-labelledby="kenshi-start-format-heading" className={sectionCardClassName}>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            <h2 id="kenshi-start-format-heading" className={sectionHeadingClassName}>
              {t.format.heading}
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-gray-400">{t.format.hint}</p>

          <div
            role="tablist"
            aria-label={t.format.heading}
            className="mt-4 grid gap-2 sm:grid-cols-3"
          >
            {OUTPUT_FORMATS.map((option) => {
              const active = format === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFormat(option);
                    setCopyStatus(null);
                  }}
                  className={formatOptionClassName(active)}
                >
                  <span className="text-sm font-semibold">
                    {t.format.options[option].label}
                  </span>
                  <code
                    className={[
                      'font-mono text-[11px] tabular-nums',
                      active ? 'text-amber-300' : 'text-gray-500',
                    ].join(' ')}
                  >
                    {t.format.options[option].file}
                  </code>
                </button>
              );
            })}
          </div>
        </section>

        {format === 'docker' && (
          <section
            aria-labelledby="kenshi-start-docker-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-start-docker-heading" className={sectionHeadingClassName}>
                {t.sections.docker}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <SelectField<KenshiDockerTag>
                id="kenshi-start-docker-tag"
                label={f.dockerTag.label}
                hint={f.dockerTag.hint}
                value={config.dockerTag}
                options={KENSHI_DOCKER_TAGS}
                optionLabels={f.dockerTag.options}
                onChange={(value) => updateConfig('dockerTag', value)}
              />

              {config.dockerTag !== '0.59.2' && (
                <p
                  role="status"
                  className="rounded-lg border border-amber-300/25 bg-amber-300/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-200"
                >
                  {f.dockerTag.warning}
                </p>
              )}

              <ToggleCard
                id="kenshi-start-pull-always"
                label={f.pullAlways.label}
                hint={f.pullAlways.hint}
                checked={config.pullAlways}
                onToggle={() => updateConfig('pullAlways', !config.pullAlways)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField<KenshiDockerTransport>
                  id="kenshi-start-docker-transport"
                  label={f.dockerTransport.label}
                  hint={f.dockerTransport.hint}
                  value={config.dockerTransport}
                  options={KENSHI_DOCKER_TRANSPORT_OPTIONS}
                  optionLabels={f.dockerTransport.options}
                  onChange={updateDockerTransport}
                />
                <NumberField
                  id="kenshi-start-host-game-port"
                  label={f.hostGamePort.label}
                  hint={f.hostGamePort.hint}
                  value={config.hostGamePort}
                  min={KENSHI_START_LIMITS.port.min}
                  max={KENSHI_START_LIMITS.port.max}
                  onChange={updateHostGamePort}
                />
              </div>

              <ToggleCard
                id="kenshi-start-public-custom-port"
                label={f.publicOnCustomPort.label}
                hint={
                  publicPortEligible
                    ? f.publicOnCustomPort.hint
                    : f.publicOnCustomPort.disabledHint
                }
                checked={publicPortEligible && config.publicOnCustomPort}
                disabled={!publicPortEligible}
                onToggle={() => {
                  if (publicPortEligible) {
                    updateConfig('publicOnCustomPort', !config.publicOnCustomPort);
                  }
                }}
              />

              <ToggleCard
                id="kenshi-start-publish-rcon"
                label={f.publishRcon.label}
                hint={f.publishRcon.hint}
                checked={config.publishRcon}
                onToggle={() => updateConfig('publishRcon', !config.publishRcon)}
              />
              {config.publishRcon && (
                <NumberField
                  id="kenshi-start-rcon-port"
                  label={f.rconPort.label}
                  hint={f.rconPort.hint}
                  value={config.rconPort}
                  min={KENSHI_START_LIMITS.port.min}
                  max={KENSHI_START_LIMITS.port.max}
                  onChange={(value) => updateConfig('rconPort', value)}
                />
              )}

              <ToggleCard
                id="kenshi-start-publish-admin"
                label={f.publishAdmin.label}
                hint={f.publishAdmin.hint}
                checked={config.publishAdmin}
                onToggle={() => updateConfig('publishAdmin', !config.publishAdmin)}
              />
              {config.publishAdmin && (
                <NumberField
                  id="kenshi-start-admin-port"
                  label={f.adminPort.label}
                  hint={f.adminPort.hint}
                  value={config.adminPort}
                  min={KENSHI_START_LIMITS.port.min}
                  max={KENSHI_START_LIMITS.port.max}
                  onChange={(value) => updateConfig('adminPort', value)}
                />
              )}

              <FirewallPortLink lang={lang} gameSlug="kenshi" />

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  id="kenshi-start-memory"
                  label={f.memoryLimit.label}
                  hint={f.memoryLimit.hint}
                  value={config.memoryLimit}
                  placeholder={f.memoryLimit.placeholder}
                  mono
                  onChange={(value) => updateConfig('memoryLimit', value)}
                />
                <TextField
                  id="kenshi-start-timezone"
                  label={f.timezone.label}
                  hint={f.timezone.hint}
                  value={config.timezone}
                  placeholder={f.timezone.placeholder}
                  mono
                  onChange={(value) => updateConfig('timezone', value)}
                />
              </div>

              <p className="rounded-lg border border-white/[0.10] bg-[#16181d] px-4 py-3 text-xs leading-relaxed text-gray-400">
                {t.dockerEntrypointNote}
              </p>
              <p className="rounded-lg border border-white/[0.10] bg-[#16181d] px-4 py-3 text-xs leading-relaxed text-gray-400">
                {t.dockerStopNote}
              </p>
            </div>
          </section>
        )}

        {format !== 'docker' && (
          <section
            aria-labelledby="kenshi-start-script-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <h2 id="kenshi-start-script-heading" className={sectionHeadingClassName}>
                {t.sections.script}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              {format === 'windows' ? (
                <>
                  <TextField
                    id="kenshi-start-windows-kenshi-path"
                    label={f.windowsKenshiPath.label}
                    hint={f.windowsKenshiPath.hint}
                    value={config.windowsKenshiPath}
                    mono
                    onChange={(value) => updateConfig('windowsKenshiPath', value)}
                  />
                  <TextField
                    id="kenshi-start-windows-data-dir"
                    label={f.windowsDataDir.label}
                    hint={f.windowsDataDir.hint}
                    value={config.windowsDataDir}
                    mono
                    onChange={(value) => updateConfig('windowsDataDir', value)}
                  />
                </>
              ) : (
                <>
                  <TextField
                    id="kenshi-start-linux-kenshi-path"
                    label={f.linuxKenshiPath.label}
                    hint={f.linuxKenshiPath.hint}
                    value={config.linuxKenshiPath}
                    mono
                    onChange={(value) => updateConfig('linuxKenshiPath', value)}
                  />
                  <TextField
                    id="kenshi-start-linux-data-dir"
                    label={f.linuxDataDir.label}
                    hint={f.linuxDataDir.hint}
                    value={config.linuxDataDir}
                    mono
                    onChange={(value) => updateConfig('linuxDataDir', value)}
                  />
                </>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  id="kenshi-start-listen-port"
                  label={f.listenPort.label}
                  hint={f.listenPort.hint}
                  value={config.listenPort}
                  min={KENSHI_START_LIMITS.port.min}
                  max={KENSHI_START_LIMITS.port.max}
                  onChange={(value) => updateConfig('listenPort', value)}
                />
                <SelectField<KenshiWorldMode>
                  id="kenshi-start-world-mode"
                  label={f.worldMode.label}
                  hint={f.worldMode.hint}
                  value={config.worldMode}
                  options={KENSHI_WORLD_MODE_OPTIONS}
                  optionLabels={f.worldMode.options}
                  onChange={(value) => updateConfig('worldMode', value)}
                />
              </div>

              {config.worldMode === 'new' && (
                <TextField
                  id="kenshi-start-new-game-start"
                  label={f.newGameStart.label}
                  hint={f.newGameStart.hint}
                  value={config.newGameStart}
                  placeholder={f.newGameStart.placeholder}
                  onChange={(value) => updateConfig('newGameStart', value)}
                />
              )}

              {config.worldMode === 'load' && (
                <TextField
                  id="kenshi-start-load-save"
                  label={f.loadSaveFolder.label}
                  hint={f.loadSaveFolder.hint}
                  value={config.loadSaveFolder}
                  placeholder={f.loadSaveFolder.placeholder}
                  mono
                  onChange={(value) => updateConfig('loadSaveFolder', value)}
                />
              )}

              <FirewallPortLink lang={lang} gameSlug="kenshi" />

              <ToggleCard
                id="kenshi-start-restart"
                label={f.restartOnCrash.label}
                hint={f.restartOnCrash.hint}
                checked={config.restartOnCrash}
                onToggle={() => updateConfig('restartOnCrash', !config.restartOnCrash)}
              />

              {config.restartOnCrash && (
                <SelectField<KenshiRestartMode>
                  id="kenshi-start-restart-mode"
                  label={f.restartMode.label}
                  hint={f.restartMode.hint}
                  value={config.restartMode}
                  options={KENSHI_RESTART_MODE_OPTIONS}
                  optionLabels={f.restartMode.options}
                  onChange={(value) => updateConfig('restartMode', value)}
                />
              )}
            </div>
          </section>
        )}

        <section
          aria-labelledby="kenshi-start-output-heading"
          className={sectionCardClassName}
        >
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            <h2 id="kenshi-start-output-heading" className={sectionHeadingClassName}>
              {t.output.title}
            </h2>
          </div>

          <div className="mt-4 rounded-lg border border-white/[0.10] bg-[#16181d] px-4 py-3">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-gray-500">
              {t.nextSteps.heading}
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-gray-400">
              {t.nextSteps.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
              <code className="rounded-md border border-white/[0.10] bg-[#111317] px-2.5 py-1 font-mono text-[11px] font-medium text-gray-300">
                {OUTPUT_FILENAMES[format]}
              </code>

              <div className="flex flex-wrap items-center gap-2">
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

            <pre className="max-h-[36rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-[13px]">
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
        </section>
      </div>
    </div>
  );
}
