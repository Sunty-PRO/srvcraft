import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import FirewallPortLink from './FirewallPortLink';
import {
  KENSHI_NAV_PREBAKE_OPTIONS,
  KENSHI_ON_OFF_OPTIONS,
  KENSHI_START_LIMITS,
  KENSHI_START_TRANSPORT_OPTIONS,
  KENSHI_WORLD_LOAD_OPTIONS,
  buildKenshiStartToolUrl,
  generateKenshiDockerCompose,
  generateKenshiLinuxScript,
  generateKenshiWindowsScript,
  getDefaultKenshiStartConfig,
  type KenshiNavPrebake,
  type KenshiOnOff,
  type KenshiStartConfig,
  type KenshiStartFormat,
  type KenshiStartTransport,
  type KenshiWorldLoadMode,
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
        'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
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
        <div className="min-w-0 flex-1">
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

function OptionalNumberField({
  id,
  label,
  hint,
  value,
  min,
  max,
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  placeholder?: string;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(value > 0 ? String(value) : '');

  useEffect(() => {
    setDraft((previous) => {
      if (previous.trim() === '' && value === 0) return previous;
      const parsed = Number(previous);
      if (previous.trim() !== '' && Number.isFinite(parsed) && parsed === value) return previous;
      return value > 0 ? String(value) : '';
    });
  }, [value]);

  const handleChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '') {
      onChange(0);
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      onChange(Math.min(max, Math.max(min, Math.round(parsed))));
    }
  };

  const handleBlur = () => {
    if (draft.trim() === '') {
      onChange(0);
      setDraft('');
      return;
    }
    if (!Number.isFinite(Number(draft))) {
      setDraft(value > 0 ? String(value) : '');
      return;
    }
    const next = Math.min(max, Math.max(min, Math.round(Number(draft))));
    onChange(next);
    setDraft(String(next));
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-100">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={draft}
        placeholder={placeholder}
        aria-describedby={`${id}-hint`}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={handleBlur}
        className={`${fieldControlClassName} font-mono tabular-nums`}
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

  return (
    <div lang={lang} className="w-full">
      <div className="space-y-6">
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

        <section aria-labelledby="kenshi-start-server-heading" className={sectionCardClassName}>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            <h2 id="kenshi-start-server-heading" className={sectionHeadingClassName}>
              {t.sections.server}
            </h2>
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="kenshi-start-server-name"
                label={t.fields.serverName.label}
                hint={t.fields.serverName.hint}
                value={config.serverName}
                placeholder={t.fields.serverName.placeholder}
                onChange={(value) => updateConfig('serverName', value)}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="kenshi-start-player-mode"
                  className="block text-sm font-semibold text-gray-100"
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
                  className={fieldControlClassName}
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
                  className="text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.playerMode.hint}
                </p>
              </div>
            </div>

            <SelectField<KenshiStartTransport>
              id="kenshi-start-transport"
              label={t.fields.transport.label}
              hint={t.fields.transport.hint}
              value={config.transport}
              options={KENSHI_START_TRANSPORT_OPTIONS}
              optionLabels={t.fields.transport.options}
              onChange={(value) => updateConfig('transport', value)}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <NumberField
                id="kenshi-start-game-port"
                label={t.fields.gamePort.label}
                hint={t.fields.gamePort.hint}
                value={config.gamePort}
                min={KENSHI_START_LIMITS.port.min}
                max={KENSHI_START_LIMITS.port.max}
                onChange={(value) => updateConfig('gamePort', value)}
              />
              <NumberField
                id="kenshi-start-rcon-port"
                label={t.fields.rconPort.label}
                hint={t.fields.rconPort.hint}
                value={config.rconPort}
                min={KENSHI_START_LIMITS.optionalPort.min}
                max={KENSHI_START_LIMITS.optionalPort.max}
                onChange={(value) => updateConfig('rconPort', value)}
              />
              <NumberField
                id="kenshi-start-admin-port"
                label={t.fields.adminPort.label}
                hint={t.fields.adminPort.hint}
                value={config.adminPort}
                min={KENSHI_START_LIMITS.optionalPort.min}
                max={KENSHI_START_LIMITS.optionalPort.max}
                onChange={(value) => updateConfig('adminPort', value)}
              />
            </div>

            <FirewallPortLink lang={lang} gameSlug="kenshi" />

            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField
                id="kenshi-start-max-players"
                label={t.fields.maxPlayers.label}
                hint={t.fields.maxPlayers.hint}
                value={config.maxPlayers}
                min={KENSHI_START_LIMITS.maxPlayers.min}
                max={KENSHI_START_LIMITS.maxPlayers.max}
                onChange={(value) => updateConfig('maxPlayers', value)}
              />

              <ToggleCard
                id="kenshi-start-public"
                label={t.fields.public.label}
                hint={t.fields.public.hint}
                checked={config.public}
                onToggle={() => updateConfig('public', !config.public)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ToggleCard
                id="kenshi-start-utf8-names"
                label={t.fields.utf8Names.label}
                hint={t.fields.utf8Names.hint}
                checked={config.utf8Names}
                onToggle={() => updateConfig('utf8Names', !config.utf8Names)}
              />
              <ToggleCard
                id="kenshi-start-allow-client-mods"
                label={t.fields.allowClientMods.label}
                hint={t.fields.allowClientMods.hint}
                checked={config.allowClientMods}
                onToggle={() => updateConfig('allowClientMods', !config.allowClientMods)}
              />
              <ToggleCard
                id="kenshi-start-pause-when-empty"
                label={t.fields.pauseWhenEmpty.label}
                hint={t.fields.pauseWhenEmpty.hint}
                checked={config.pauseWhenEmpty}
                onToggle={() => updateConfig('pauseWhenEmpty', !config.pauseWhenEmpty)}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="kenshi-start-world-heading" className={sectionCardClassName}>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            <h2 id="kenshi-start-world-heading" className={sectionHeadingClassName}>
              {t.sections.world}
            </h2>
          </div>

          <div className="mt-5 space-y-4">
            <SelectField<KenshiWorldLoadMode>
              id="kenshi-start-world-load"
              label={t.fields.worldLoadMode.label}
              hint={t.fields.worldLoadMode.hint}
              value={config.worldLoadMode}
              options={KENSHI_WORLD_LOAD_OPTIONS}
              optionLabels={t.fields.worldLoadMode.options}
              onChange={(value) => updateConfig('worldLoadMode', value)}
            />

            {config.worldLoadMode === 'load' && (
              <TextField
                id="kenshi-start-load-save"
                label={t.fields.loadSave.label}
                hint={t.fields.loadSave.hint}
                value={config.loadSave}
                placeholder={t.fields.loadSave.placeholder}
                mono
                onChange={(value) => updateConfig('loadSave', value)}
              />
            )}

            {config.worldLoadMode === 'new-game' && (
              <TextField
                id="kenshi-start-new-game-start"
                label={t.fields.newGameStart.label}
                hint={t.fields.newGameStart.hint}
                value={config.newGameStart}
                placeholder={t.fields.newGameStart.placeholder}
                mono
                onChange={(value) => updateConfig('newGameStart', value)}
              />
            )}
          </div>
        </section>

        <details className={`group ${sectionCardClassName}`}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              <span className={sectionHeadingClassName}>{t.sections.performance}</span>
            </span>
            <svg
              className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>

          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField<KenshiNavPrebake>
                id="kenshi-start-nav-prebake"
                label={t.fields.navPrebake.label}
                hint={t.fields.navPrebake.hint}
                value={config.navPrebake}
                options={KENSHI_NAV_PREBAKE_OPTIONS}
                optionLabels={t.fields.navPrebake.options}
                onChange={(value) => updateConfig('navPrebake', value)}
              />
              <OptionalNumberField
                id="kenshi-start-sim-threads"
                label={t.fields.simThreads.label}
                hint={t.fields.simThreads.hint}
                value={config.simThreads}
                min={KENSHI_START_LIMITS.simThreads.min}
                max={KENSHI_START_LIMITS.simThreads.max}
                placeholder={t.fields.simThreads.placeholder}
                onChange={(value) => updateConfig('simThreads', value)}
              />
              <SelectField<KenshiOnOff>
                id="kenshi-start-slowshift"
                label={t.fields.slowShift.label}
                hint={t.fields.slowShift.hint}
                value={config.slowShift}
                options={KENSHI_ON_OFF_OPTIONS}
                optionLabels={t.fields.slowShift.options}
                onChange={(value) => updateConfig('slowShift', value)}
              />
              <NumberField
                id="kenshi-start-send-rate"
                label={t.fields.sendRate.label}
                hint={t.fields.sendRate.hint}
                value={config.sendRate}
                min={KENSHI_START_LIMITS.sendRate.min}
                max={KENSHI_START_LIMITS.sendRate.max}
                onChange={(value) => updateConfig('sendRate', value)}
              />
            </div>

            {format !== 'windows' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField<KenshiOnOff>
                  id="kenshi-start-pin-cores"
                  label={t.fields.pinCores.label}
                  hint={t.fields.pinCores.hint}
                  value={config.pinCores}
                  options={KENSHI_ON_OFF_OPTIONS}
                  optionLabels={t.fields.pinCores.options}
                  onChange={(value) => updateConfig('pinCores', value)}
                />
                <SelectField<KenshiOnOff>
                  id="kenshi-start-huge-pages"
                  label={t.fields.hugePages.label}
                  hint={t.fields.hugePages.hint}
                  value={config.hugePages}
                  options={KENSHI_ON_OFF_OPTIONS}
                  optionLabels={t.fields.hugePages.options}
                  onChange={(value) => updateConfig('hugePages', value)}
                />
              </div>
            )}
          </div>
        </details>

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
              <ToggleCard
                id="kenshi-start-auto-update"
                label={t.fields.autoUpdate.label}
                hint={t.fields.autoUpdate.hint}
                checked={config.autoUpdate}
                onToggle={() => updateConfig('autoUpdate', !config.autoUpdate)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  id="kenshi-start-memory"
                  label={t.fields.memoryLimit.label}
                  hint={t.fields.memoryLimit.hint}
                  value={config.memoryLimit}
                  placeholder={t.fields.memoryLimit.placeholder}
                  mono
                  onChange={(value) => updateConfig('memoryLimit', value)}
                />
                <TextField
                  id="kenshi-start-timezone"
                  label={t.fields.timezone.label}
                  hint={t.fields.timezone.hint}
                  value={config.timezone}
                  placeholder={t.fields.timezone.placeholder}
                  mono
                  onChange={(value) => updateConfig('timezone', value)}
                />
              </div>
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
              <ToggleCard
                id="kenshi-start-restart"
                label={t.fields.restartOnCrash.label}
                hint={t.fields.restartOnCrash.hint}
                checked={config.restartOnCrash}
                onToggle={() => updateConfig('restartOnCrash', !config.restartOnCrash)}
              />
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
