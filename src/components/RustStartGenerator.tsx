import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import FirewallPortLink from './FirewallPortLink';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';
import {
  RUST_MAP_LEVELS,
  RUST_START_DEFAULTS,
  RUST_START_LIMITS,
  RUST_START_PRESETS,
  generateDockerCompose,
  generateLinuxStartScript,
  generateRandomSeed,
  generateStrongPassword,
  generateSystemdUnit,
  generateUfwHint,
  generateWindowsStartScript,
  findRustPortConflicts,
  getRecommendedRustQueryPort,
  isPresetActive,
  sanitizeIdentityInput,
  type RustMapLevel,
  type RustStartConfig,
} from '../utils/rustStartGenerator';

export interface RustStartGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['rustStartGenerator'];
}

type OutputFormat = 'linux' | 'windows' | 'systemd' | 'docker';
type CopyStatus = 'copied' | 'error' | null;

const OUTPUT_FORMATS: readonly OutputFormat[] = ['linux', 'windows', 'systemd', 'docker'];

const OUTPUT_FILENAMES: Record<OutputFormat, string> = {
  linux: 'start.sh',
  windows: 'start.bat',
  systemd: 'rust.service',
  docker: 'docker-compose.yml',
};

const LEVEL_LABEL_KEYS: Record<RustMapLevel, 'procedural' | 'barren' | 'hapis' | 'savas'> = {
  'Procedural Map': 'procedural',
  Barren: 'barren',
  HapisIsland: 'hapis',
  SavasIsland: 'savas',
};

const STATUS_DURATION_MS = 2000;

const fieldControlClassName =
  'w-full rounded-lg border border-white/[0.10] bg-[#272b34] px-3 py-2 text-sm text-gray-100 transition-colors placeholder:text-gray-500 focus:border-white/[0.25] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/[0.15]';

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
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        checked ? 'bg-orange-500' : 'bg-[#272b34]',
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

function FieldHint({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="mt-1.5 text-xs leading-relaxed text-gray-400">
      {children}
    </p>
  );
}

function ToggleCard({
  id,
  label,
  hint,
  checked,
  onToggle,
  className,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <div
      className={`rounded-lg border border-white/[0.10] bg-[#16181d] p-4 ${className ?? ''}`}
    >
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

export default function RustStartGenerator({ lang, translations }: RustStartGeneratorProps) {
  const t = translations;
  const toolUrl = useCanonicalToolUrl(`https://srvcraft.pro/${lang}/rust/start-generator/`);
  const [config, setConfig] = useState<RustStartConfig>(() => ({ ...RUST_START_DEFAULTS }));
  const [format, setFormat] = useState<OutputFormat>('linux');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateConfig = <K extends keyof RustStartConfig>(key: K, value: RustStartConfig[K]) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const updatePortOrRcon = (key: 'port' | 'rconPort', value: number) => {
    setConfig((previous) => {
      const previousRecommended = getRecommendedRustQueryPort(previous.port, previous.rconPort);
      const next = { ...previous, [key]: value };
      const nextRecommended = getRecommendedRustQueryPort(next.port, next.rconPort);
      const queryWasRecommended =
        previousRecommended !== null && previous.queryport === previousRecommended;
      const queryCollides =
        previous.queryport === next.port ||
        previous.queryport === next.rconPort ||
        previous.queryport === previous.port ||
        previous.queryport === previous.rconPort;
      if (nextRecommended !== null && (queryWasRecommended || queryCollides)) {
        next.queryport = nextRecommended;
      }
      return next;
    });
  };

  const applyPreset = (preset: (typeof RUST_START_PRESETS)[number]) => {
    setConfig((previous) => ({ ...previous, ...preset.values }));
  };

  const activePresetId = RUST_START_PRESETS.find((preset) => isPresetActive(config, preset))?.id ?? null;

  const outputs = useMemo(
    () => ({
      linux: generateLinuxStartScript(config, toolUrl),
      windows: generateWindowsStartScript(config, toolUrl),
      systemd: generateSystemdUnit(config, toolUrl),
      docker: generateDockerCompose(config, toolUrl),
    }),
    [config, toolUrl],
  );

  const output = outputs[format];
  const ufwHint = useMemo(() => generateUfwHint(config), [config]);
  const recommendedQueryPort = getRecommendedRustQueryPort(config.port, config.rconPort);
  const portConflicts = findRustPortConflicts(config);
  const hasPortConflicts = portConflicts.length > 0;
  const duplicatePorts = Array.from(
    new Set(
      portConflicts.map((key) => config[key]),
    ),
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
    if (hasPortConflicts) return;
    const succeeded = await copyTextToClipboard(output);
    flashCopyStatus(succeeded ? 'copied' : 'error');
    if (succeeded) trackGoal('tool_copy', { tool: 'rust-start-generator' });
  };

  const handleDownload = () => {
    if (hasPortConflicts) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = OUTPUT_FILENAMES[format];
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    trackGoal('tool_download', { tool: 'rust-start-generator' });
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

  const sectionHeadingClassName = 'text-xs font-semibold uppercase tracking-wide text-orange-300';

  return (
    <div lang={lang} className="w-full">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t.quickPresets.label}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {RUST_START_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(preset)}
                className={[
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 motion-reduce:transition-none',
                  active
                    ? 'border-orange-400/50 bg-orange-400/10 text-orange-300'
                    : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                ].join(' ')}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-orange-400' : 'bg-gray-600'}`}
                  aria-hidden="true"
                />
                {t.quickPresets[preset.id]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-start">
        <div className="space-y-4">
          <section
            aria-labelledby="rust-start-world-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />
              <h2 id="rust-start-world-heading" className={sectionHeadingClassName}>
                {t.sections.world}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rust-start-hostname"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.hostname}
                  </label>
                  <input
                    id="rust-start-hostname"
                    type="text"
                    value={config.hostname}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('hostname', event.target.value)}
                    className={`mt-2 ${fieldControlClassName}`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="rust-start-identity"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.identity}
                  </label>
                  <input
                    id="rust-start-identity"
                    type="text"
                    value={config.identity}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="rust-start-identity-hint"
                    onChange={(event) =>
                      updateConfig('identity', sanitizeIdentityInput(event.target.value))
                    }
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <FieldHint id="rust-start-identity-hint">{t.fields.identityHint}</FieldHint>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rust-start-level"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.level}
                  </label>
                  <select
                    id="rust-start-level"
                    value={config.level}
                    onChange={(event) => updateConfig('level', event.target.value as RustMapLevel)}
                    className={`mt-2 ${fieldControlClassName}`}
                  >
                    {RUST_MAP_LEVELS.map((level) => (
                      <option
                        key={level}
                        value={level}
                        className="bg-[#1e2128] text-gray-100"
                      >
                        {t.levels[LEVEL_LABEL_KEYS[level]]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="rust-start-seed"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.seed}
                  </label>
                  <div className="mt-2 flex gap-2">
                    <NumberInput
                      id="rust-start-seed"
                      value={config.seed}
                      min={RUST_START_LIMITS.seed.min}
                      max={RUST_START_LIMITS.seed.max}
                      describedBy="rust-start-seed-hint"
                      onChange={(value) => updateConfig('seed', value)}
                      className="min-w-0 flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => updateConfig('seed', generateRandomSeed())}
                      className={`${actionButtonClassName} shrink-0`}
                    >
                      {t.fields.randomSeed}
                    </button>
                  </div>
                  <FieldHint id="rust-start-seed-hint">{t.fields.seedHint}</FieldHint>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rust-start-worldsize"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.worldsize}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="rust-start-worldsize"
                      value={config.worldsize}
                      min={RUST_START_LIMITS.worldsize.min}
                      max={RUST_START_LIMITS.worldsize.max}
                      describedBy="rust-start-worldsize-hint"
                      onChange={(value) => updateConfig('worldsize', value)}
                    />
                  </div>
                  <FieldHint id="rust-start-worldsize-hint">{t.fields.worldsizeHint}</FieldHint>
                </div>
                <div>
                  <label
                    htmlFor="rust-start-maxplayers"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.maxplayers}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="rust-start-maxplayers"
                      value={config.maxplayers}
                      min={RUST_START_LIMITS.maxplayers.min}
                      max={RUST_START_LIMITS.maxplayers.max}
                      describedBy="rust-start-maxplayers-hint"
                      onChange={(value) => updateConfig('maxplayers', value)}
                    />
                  </div>
                  <FieldHint id="rust-start-maxplayers-hint">{t.fields.maxplayersHint}</FieldHint>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rust-start-saveinterval"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.saveinterval}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="rust-start-saveinterval"
                      value={config.saveinterval}
                      min={RUST_START_LIMITS.saveinterval.min}
                      max={RUST_START_LIMITS.saveinterval.max}
                      describedBy="rust-start-saveinterval-hint"
                      onChange={(value) => updateConfig('saveinterval', value)}
                    />
                  </div>
                  <FieldHint id="rust-start-saveinterval-hint">
                    {t.fields.saveintervalHint}
                  </FieldHint>
                </div>
                <div>
                  <label
                    htmlFor="rust-start-tickrate"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.tickrate}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="rust-start-tickrate"
                      value={config.tickrate}
                      min={RUST_START_LIMITS.tickrate.min}
                      max={RUST_START_LIMITS.tickrate.max}
                      describedBy="rust-start-tickrate-hint"
                      onChange={(value) => updateConfig('tickrate', value)}
                    />
                  </div>
                  <FieldHint id="rust-start-tickrate-hint">{t.fields.tickrateHint}</FieldHint>
                </div>
              </div>

              <ToggleCard
                id="rust-start-pve"
                label={t.fields.pve}
                hint={t.fields.pveHint}
                checked={config.pve}
                onToggle={() => updateConfig('pve', !config.pve)}
              />
            </div>
          </section>

          <section
            aria-labelledby="rust-start-network-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />
              <h2 id="rust-start-network-heading" className={sectionHeadingClassName}>
                {t.sections.network}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rust-start-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.port}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="rust-start-port"
                      value={config.port}
                      min={RUST_START_LIMITS.port.min}
                      max={RUST_START_LIMITS.port.max}
                      describedBy="rust-start-port-hint"
                      onChange={(value) => updatePortOrRcon('port', value)}
                    />
                  </div>
                  <FieldHint id="rust-start-port-hint">{t.fields.portHint}</FieldHint>
                </div>
                <div>
                  <label
                    htmlFor="rust-start-queryport"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.queryport}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="rust-start-queryport"
                      value={config.queryport}
                      min={RUST_START_LIMITS.port.min}
                      max={RUST_START_LIMITS.port.max}
                      describedBy="rust-start-queryport-hint"
                      onChange={(value) => updateConfig('queryport', value)}
                    />
                  </div>
                  {recommendedQueryPort !== null &&
                    recommendedQueryPort !== config.queryport && (
                      <button
                        type="button"
                        onClick={() => updateConfig('queryport', recommendedQueryPort)}
                        className={`${actionButtonClassName} mt-2`}
                      >
                        {t.fields.useRecommendedQueryport.replace(
                          '{port}',
                          String(recommendedQueryPort),
                        )}
                      </button>
                    )}
                  <FieldHint id="rust-start-queryport-hint">{t.fields.queryportHint}</FieldHint>
                </div>
                <div>
                  <label
                    htmlFor="rust-start-rcon-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.rconPort}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="rust-start-rcon-port"
                      value={config.rconPort}
                      min={RUST_START_LIMITS.port.min}
                      max={RUST_START_LIMITS.port.max}
                      describedBy="rust-start-rcon-port-hint"
                      onChange={(value) => updatePortOrRcon('rconPort', value)}
                    />
                  </div>
                  <FieldHint id="rust-start-rcon-port-hint">{t.fields.rconPortHint}</FieldHint>
                </div>
                <div>
                  <label
                    htmlFor="rust-start-app-port"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.appPort}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="rust-start-app-port"
                      value={config.appPort}
                      min={RUST_START_LIMITS.port.min}
                      max={RUST_START_LIMITS.port.max}
                      describedBy="rust-start-app-port-hint"
                      onChange={(value) => updateConfig('appPort', value)}
                    />
                  </div>
                  <FieldHint id="rust-start-app-port-hint">{t.fields.appPortHint}</FieldHint>
                </div>
              </div>

              {hasPortConflicts && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-400/30 bg-red-400/[0.06] px-3.5 py-3 text-xs leading-relaxed text-red-200"
                >
                  {t.fields.portConflictError.replace(
                    '{ports}',
                    duplicatePorts.join(', '),
                  )}
                </p>
              )}

              <FirewallPortLink lang={lang} gameSlug="rust" className="text-xs leading-relaxed text-gray-400" />

              <ToggleCard
                id="rust-start-rcon-web"
                label={t.fields.rconWeb}
                hint={t.fields.rconWebHint}
                checked={config.rconWeb}
                onToggle={() => updateConfig('rconWeb', !config.rconWeb)}
              />

              <div>
                <label
                  htmlFor="rust-start-rcon-password"
                  className="block text-sm font-medium text-gray-300"
                >
                  {t.fields.rconPassword}
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="rust-start-rcon-password"
                    type="text"
                    value={config.rconPassword}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="rust-start-rcon-password-hint"
                    onChange={(event) => updateConfig('rconPassword', event.target.value)}
                    className={`${fieldControlClassName} min-w-0 flex-1 font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => updateConfig('rconPassword', generateStrongPassword())}
                    className={`${actionButtonClassName} shrink-0`}
                  >
                    {t.fields.generatePassword}
                  </button>
                </div>
                <FieldHint id="rust-start-rcon-password-hint">
                  {t.fields.rconPasswordHint}
                </FieldHint>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="rust-start-runtime-heading"
            className="rounded-xl border border-white/[0.10] bg-[#1e2128] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6"
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />
              <h2 id="rust-start-runtime-heading" className={sectionHeadingClassName}>
                {t.sections.runtime}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <ToggleCard
                  id="rust-start-auto-update"
                  label={t.fields.autoUpdate}
                  hint={t.fields.autoUpdateHint}
                  checked={config.autoUpdate}
                  onToggle={() => updateConfig('autoUpdate', !config.autoUpdate)}
                />
                <ToggleCard
                  id="rust-start-auto-restart"
                  label={t.fields.autoRestart}
                  hint={t.fields.autoRestartHint}
                  checked={config.autoRestart}
                  onToggle={() => updateConfig('autoRestart', !config.autoRestart)}
                />
              </div>

              {config.autoUpdate && (
                <aside className="rounded-lg border border-amber-400/30 bg-amber-400/[0.06] p-4 text-xs leading-relaxed text-amber-100">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-amber-300">
                    {t.fields.autoUpdateOxideTitle}
                  </p>
                  <p className="mt-1.5">{t.fields.autoUpdateOxideWarning}</p>
                  <a
                    href={`/${lang}/rust/guides/rust-oxide-umod-carbon-plugins/`}
                    className="mt-2 inline-flex font-medium text-amber-200 underline decoration-amber-400/40 underline-offset-2 hover:text-amber-100"
                  >
                    {t.fields.autoUpdateGuideLink}
                  </a>
                </aside>
              )}

              <ToggleCard
                id="rust-start-ld-path"
                label={t.fields.exportLdLibraryPath}
                hint={t.fields.exportLdLibraryPathHint}
                checked={config.exportLdLibraryPath}
                onToggle={() => updateConfig('exportLdLibraryPath', !config.exportLdLibraryPath)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rust-start-memory-limit"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.memoryLimit.label}
                  </label>
                  <input
                    id="rust-start-memory-limit"
                    type="text"
                    value={config.memoryLimit ?? ''}
                    placeholder={t.fields.memoryLimit.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="rust-start-memory-limit-hint"
                    onChange={(event) => updateConfig('memoryLimit', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <FieldHint id="rust-start-memory-limit-hint">
                    {t.fields.memoryLimit.hint}
                  </FieldHint>
                </div>
                <div>
                  <label
                    htmlFor="rust-start-install-linux"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.installPathLinux}
                  </label>
                  <input
                    id="rust-start-install-linux"
                    type="text"
                    value={config.installPathLinux}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('installPathLinux', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="rust-start-install-windows"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.installPathWindows}
                  </label>
                  <input
                    id="rust-start-install-windows"
                    type="text"
                    value={config.installPathWindows}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('installPathWindows', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="rust-start-steamcmd-linux"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.steamcmdPathLinux}
                  </label>
                  <input
                    id="rust-start-steamcmd-linux"
                    type="text"
                    value={config.steamcmdPathLinux}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('steamcmdPathLinux', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="rust-start-steamcmd-windows"
                    className="block text-sm font-medium text-gray-300"
                  >
                    {t.fields.steamcmdPathWindows}
                  </label>
                  <input
                    id="rust-start-steamcmd-windows"
                    type="text"
                    value={config.steamcmdPathWindows}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('steamcmdPathWindows', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside
          aria-labelledby="rust-start-output-heading"
          className="lg:sticky lg:top-20 lg:self-start"
        >
          <h2
            id="rust-start-output-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400" aria-hidden="true" />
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
                  disabled={hasPortConflicts}
                  aria-label={copyLabel}
                  className={`${actionButtonClassName} disabled:cursor-not-allowed disabled:opacity-40 ${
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
                  disabled={hasPortConflicts}
                  aria-label={t.output.download}
                  className={`${actionButtonClassName} disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  <DownloadIcon />
                  <span>{t.output.download}</span>
                </button>
              </div>
            </div>

            <pre className="max-h-[28rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-gray-200 sm:text-[13px]">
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

          {format === 'docker' && (
            <p className="mt-3 rounded-lg border border-white/[0.10] bg-[#111317] px-3.5 py-3 text-xs leading-relaxed text-gray-400">
              {t.output.dockerNote}
            </p>
          )}

          <div className="mt-3 rounded-lg border border-white/[0.10] bg-[#111317] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-gray-500">
              {t.firewall.label}
            </p>
            <code className="mt-1.5 block overflow-x-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed tabular-nums text-gray-300">
              {ufwHint}
            </code>
          </div>
        </aside>
      </div>
    </div>
  );
}
