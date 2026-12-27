import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { trackGoal } from '../utils/analytics';
import {
  PALWORLD_DOCKER_LIMITS,
  PALWORLD_DOCKER_PRESETS,
  findActivePalworldDockerPreset,
  generatePalworldAdminPassword,
  generatePalworldDockerCompose,
  generatePalworldWindowsScript,
  getPalworldDockerDefaults,
  getRecommendedPalworldRamGb,
  type PalworldDockerConfig,
  type PalworldDockerPreset,
} from '../utils/palworldDockerGenerator';
import InfraRecommendationCard from './InfraRecommendationCard';
import FirewallPortLink from './FirewallPortLink';
import { useCanonicalToolUrl } from './useCanonicalToolUrl';

export interface PalworldDockerGeneratorProps {
  lang: 'en' | 'ru';
  translations: Translations['palworldDockerGenerator'];
}

type CopyStatus = 'copied' | 'error' | null;
type OutputPlatform = 'docker' | 'windows';

const PLATFORM_TABS: readonly OutputPlatform[] = ['docker', 'windows'];

const STATUS_DURATION_MS = 2000;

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
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palworld/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#16181d] motion-reduce:transition-none',
        checked ? 'bg-palworld' : 'bg-[#272b34]',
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
          <label htmlFor={id} className="cursor-pointer font-mono text-sm font-semibold text-gray-100">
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

export default function PalworldDockerGenerator({
  lang,
  translations,
}: PalworldDockerGeneratorProps) {
  const t = translations;
  const toolUrl = useCanonicalToolUrl(`https://srvcraft.pro/${lang}/palworld/docker-compose/`);
  const [config, setConfig] = useState<PalworldDockerConfig>(() => getPalworldDockerDefaults(lang));
  const [platform, setPlatform] = useState<OutputPlatform>('docker');
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    };
  }, []);

  const updateConfig = <K extends keyof PalworldDockerConfig>(
    key: K,
    value: PalworldDockerConfig[K],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const applyPreset = (preset: PalworldDockerPreset) => {
    setConfig((previous) => ({ ...previous, ...preset.values }));
  };

  const activePresetId = findActivePalworldDockerPreset(config);
  const recommendedRamGb = getRecommendedPalworldRamGb(config.players);

  const outputs = useMemo(
    () => ({
      docker: generatePalworldDockerCompose(config, toolUrl),
      windows: generatePalworldWindowsScript(config, toolUrl),
    }),
    [config, toolUrl],
  );

  const output = outputs[platform];
  const outputFilename =
    platform === 'docker' ? t.output.filename : t.output.windowsFilename;
  const outputHeading =
    platform === 'docker' ? t.output.title : t.output.windowsTitle;

  const ramLabel = t.ram.label.replace('{ram}', String(recommendedRamGb));
  const ramHint = t.ram.hint.replace('{players}', String(config.players));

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
    if (succeeded) trackGoal('tool_copy', { tool: 'palworld-docker-compose' });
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
    trackGoal('tool_download', { tool: 'palworld-docker-compose' });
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

  return (
    <div lang={lang} className="w-full">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t.quickPresets.label}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PALWORLD_DOCKER_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(preset)}
                className={[
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palworld/60 motion-reduce:transition-none',
                  active
                    ? 'border-palworld/50 bg-palworld/10 text-palworld'
                    : 'border-white/[0.10] bg-[#16181d] text-gray-300 hover:border-white/[0.18] hover:bg-[#272b34] hover:text-gray-100',
                ].join(' ')}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-palworld' : 'bg-gray-600'}`}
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
            aria-labelledby="palworld-docker-players-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
              <h2 id="palworld-docker-players-heading" className={sectionHeadingClassName}>
                {t.sections.players}
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="palworld-docker-players"
                  className="font-mono text-sm font-medium text-gray-300"
                >
                  {t.fields.players.label}
                </label>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-palworld/30 bg-palworld/10 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-palworld">
                  {ramLabel}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <input
                  id="palworld-docker-players-range"
                  type="range"
                  min={PALWORLD_DOCKER_LIMITS.players.min}
                  max={PALWORLD_DOCKER_LIMITS.players.max}
                  step={1}
                  value={config.players}
                  aria-label={t.fields.players.label}
                  aria-describedby="palworld-docker-players-hint"
                  onChange={(event) => updateConfig('players', Number(event.target.value))}
                  className="w-full"
                />
                <div className="w-20 shrink-0">
                  <NumberInput
                    id="palworld-docker-players"
                    value={config.players}
                    min={PALWORLD_DOCKER_LIMITS.players.min}
                    max={PALWORLD_DOCKER_LIMITS.players.max}
                    describedBy="palworld-docker-players-hint"
                    onChange={(value) => updateConfig('players', value)}
                  />
                </div>
              </div>

              <p id="palworld-docker-players-hint" className="text-xs leading-relaxed text-gray-400">
                {t.fields.players.hint} {ramHint}
              </p>
            </div>
          </section>

          <section
            aria-labelledby="palworld-docker-identity-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
              <h2 id="palworld-docker-identity-heading" className={sectionHeadingClassName}>
                {t.sections.identity}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <p className="rounded-lg border border-white/[0.10] bg-[#16181d] px-3 py-2.5 text-xs leading-relaxed text-gray-400">
                {t.notices.dockerEnvPriority}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="palworld-docker-server-name"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.serverName.label}
                  </label>
                  <input
                    id="palworld-docker-server-name"
                    type="text"
                    value={config.serverName}
                    placeholder={t.fields.serverName.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('serverName', event.target.value)}
                    className={`mt-2 ${fieldControlClassName}`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="palworld-docker-server-description"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.serverDescription.label}
                  </label>
                  <input
                    id="palworld-docker-server-description"
                    type="text"
                    value={config.serverDescription}
                    placeholder={t.fields.serverDescription.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => updateConfig('serverDescription', event.target.value)}
                    className={`mt-2 ${fieldControlClassName}`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="palworld-docker-server-password"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.serverPassword.label}
                  </label>
                  <input
                    id="palworld-docker-server-password"
                    type="text"
                    value={config.serverPassword}
                    placeholder={t.fields.serverPassword.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="palworld-docker-server-password-hint"
                    onChange={(event) => updateConfig('serverPassword', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="palworld-docker-server-password-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.serverPassword.hint}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="palworld-docker-admin-password"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.adminPassword.label}
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="palworld-docker-admin-password"
                      type="text"
                      value={config.adminPassword}
                      placeholder={t.fields.adminPassword.placeholder}
                      autoComplete="off"
                      spellCheck={false}
                      aria-describedby="palworld-docker-admin-password-hint"
                      onChange={(event) => updateConfig('adminPassword', event.target.value)}
                      className={`${fieldControlClassName} min-w-0 flex-1 font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateConfig('adminPassword', generatePalworldAdminPassword())
                      }
                      className={`${actionButtonClassName} shrink-0`}
                    >
                      {t.fields.generatePassword}
                    </button>
                  </div>
                  <p
                    id="palworld-docker-admin-password-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.adminPassword.hint}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleCard
                  id="palworld-docker-community"
                  label={t.fields.community.label}
                  hint={t.fields.community.hint}
                  checked={config.community}
                  onToggle={() => updateConfig('community', !config.community)}
                />
                <ToggleCard
                  id="palworld-docker-multithreading"
                  label={t.fields.multithreading.label}
                  hint={t.fields.multithreading.hint}
                  checked={config.multithreading}
                  onToggle={() => updateConfig('multithreading', !config.multithreading)}
                />
              </div>
            </div>
          </section>

          <section aria-labelledby="palworld-docker-network-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
              <h2 id="palworld-docker-network-heading" className={sectionHeadingClassName}>
                {t.sections.network}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="palworld-docker-port"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.port.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="palworld-docker-port"
                      value={config.port}
                      min={PALWORLD_DOCKER_LIMITS.port.min}
                      max={PALWORLD_DOCKER_LIMITS.port.max}
                      describedBy="palworld-docker-port-hint"
                      onChange={(value) => updateConfig('port', value)}
                    />
                  </div>
                  <p id="palworld-docker-port-hint" className="mt-1.5 text-xs leading-relaxed text-gray-400">
                    {t.fields.port.hint}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="palworld-docker-query-port"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.queryPort.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="palworld-docker-query-port"
                      value={config.queryPort}
                      min={PALWORLD_DOCKER_LIMITS.port.min}
                      max={PALWORLD_DOCKER_LIMITS.port.max}
                      describedBy="palworld-docker-query-port-hint"
                      onChange={(value) => updateConfig('queryPort', value)}
                    />
                  </div>
                  <p
                    id="palworld-docker-query-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.queryPort.hint}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="palworld-docker-rcon-port"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.rconPort.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="palworld-docker-rcon-port"
                      value={config.rconPort}
                      min={PALWORLD_DOCKER_LIMITS.port.min}
                      max={PALWORLD_DOCKER_LIMITS.port.max}
                      describedBy="palworld-docker-rcon-port-hint"
                      onChange={(value) => updateConfig('rconPort', value)}
                    />
                  </div>
                  <p
                    id="palworld-docker-rcon-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.rconPort.hint}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="palworld-docker-rest-api-port"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.restApiPort.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="palworld-docker-rest-api-port"
                      value={config.restApiPort}
                      min={PALWORLD_DOCKER_LIMITS.port.min}
                      max={PALWORLD_DOCKER_LIMITS.port.max}
                      describedBy="palworld-docker-rest-api-port-hint"
                      onChange={(value) => updateConfig('restApiPort', value)}
                    />
                  </div>
                  <p
                    id="palworld-docker-rest-api-port-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.restApiPort.hint}
                  </p>
                </div>
              </div>

              <FirewallPortLink lang={lang} gameSlug="palworld" className="mt-3 text-xs leading-relaxed text-gray-400" />

              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleCard
                  id="palworld-docker-rcon-enabled"
                  label={t.fields.rconEnabled.label}
                  hint={t.fields.rconEnabled.hint}
                  checked={config.rconEnabled}
                  onToggle={() => updateConfig('rconEnabled', !config.rconEnabled)}
                />
                <ToggleCard
                  id="palworld-docker-rest-api-enabled"
                  label={t.fields.restApiEnabled.label}
                  hint={t.fields.restApiEnabled.hint}
                  checked={config.restApiEnabled}
                  onToggle={() => updateConfig('restApiEnabled', !config.restApiEnabled)}
                />
              </div>

              <p className="rounded-lg border border-amber-400/30 bg-amber-400/[0.06] px-3 py-2.5 text-xs leading-relaxed text-amber-100">
                {t.notices.rconDeprecated}
              </p>
            </div>
          </section>

          {platform === 'docker' && (
            <section
              aria-labelledby="palworld-official-image-heading"
              className={sectionCardClassName}
            >
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
                <h2 id="palworld-official-image-heading" className={sectionHeadingClassName}>
                  {t.sections.officialImage}
                </h2>
              </div>
              <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-gray-400">
                <p>
                  {t.notices.officialImage}{' '}
                  <a
                    href="https://github.com/pocketpairjp/palworld-dedicated-server-docker"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-gray-200 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60"
                  >
                    {t.notices.officialImageLink}
                  </a>
                </p>
                <p>{t.notices.dockerDesktopWarning}</p>
              </div>
            </section>
          )}

          {platform === 'windows' && (
            <section
              aria-labelledby="palworld-windows-heading"
              className={sectionCardClassName}
            >
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
                <h2 id="palworld-windows-heading" className={sectionHeadingClassName}>
                  {t.windows.section}
                </h2>
              </div>

              <div className="mt-5 space-y-4">
                <ToggleCard
                  id="palworld-windows-auto-update"
                  label={t.windows.autoUpdate.label}
                  hint={t.windows.autoUpdate.hint}
                  checked={config.autoUpdateEnabled}
                  onToggle={() => updateConfig('autoUpdateEnabled', !config.autoUpdateEnabled)}
                />
                <p className="rounded-lg border border-white/[0.10] bg-[#16181d] px-3 py-2.5 text-xs leading-relaxed text-gray-400">
                  {t.windows.settingsNotice}
                </p>
                <p className="text-xs leading-relaxed text-gray-400">
                  {t.windows.restartLoopHint}
                </p>
              </div>
            </section>
          )}

          <section
            aria-labelledby="palworld-docker-maintenance-heading"
            className={sectionCardClassName}
          >
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
              <h2 id="palworld-docker-maintenance-heading" className={sectionHeadingClassName}>
                {t.sections.maintenance}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <ToggleCard
                id="palworld-docker-backup-enabled"
                label={t.fields.backupEnabled.label}
                hint={t.fields.backupEnabled.hint}
                checked={config.backupEnabled}
                onToggle={() => updateConfig('backupEnabled', !config.backupEnabled)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="palworld-docker-backup-cron"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.backupCronExpression.label}
                  </label>
                  <input
                    id="palworld-docker-backup-cron"
                    type="text"
                    value={config.backupCronExpression}
                    placeholder={t.fields.backupCronExpression.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="palworld-docker-backup-cron-hint"
                    onChange={(event) => updateConfig('backupCronExpression', event.target.value)}
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="palworld-docker-backup-cron-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.backupCronExpression.hint}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="palworld-docker-old-backup-days"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.oldBackupDays.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="palworld-docker-old-backup-days"
                      value={config.oldBackupDays}
                      min={PALWORLD_DOCKER_LIMITS.oldBackupDays.min}
                      max={PALWORLD_DOCKER_LIMITS.oldBackupDays.max}
                      describedBy="palworld-docker-old-backup-days-hint"
                      onChange={(value) => updateConfig('oldBackupDays', value)}
                    />
                  </div>
                  <p
                    id="palworld-docker-old-backup-days-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.oldBackupDays.hint}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleCard
                  id="palworld-docker-auto-update"
                  label={t.fields.autoUpdateEnabled.label}
                  hint={t.fields.autoUpdateEnabled.hint}
                  checked={config.autoUpdateEnabled}
                  onToggle={() => updateConfig('autoUpdateEnabled', !config.autoUpdateEnabled)}
                />
                <ToggleCard
                  id="palworld-docker-auto-reboot"
                  label={t.fields.autoRebootEnabled.label}
                  hint={t.fields.autoRebootEnabled.hint}
                  checked={config.autoRebootEnabled}
                  onToggle={() => updateConfig('autoRebootEnabled', !config.autoRebootEnabled)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="palworld-docker-auto-reboot-cron"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.autoRebootCronExpression.label}
                  </label>
                  <input
                    id="palworld-docker-auto-reboot-cron"
                    type="text"
                    value={config.autoRebootCronExpression}
                    placeholder={t.fields.autoRebootCronExpression.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby="palworld-docker-auto-reboot-cron-hint"
                    onChange={(event) =>
                      updateConfig('autoRebootCronExpression', event.target.value)
                    }
                    className={`mt-2 ${fieldControlClassName} font-mono`}
                  />
                  <p
                    id="palworld-docker-auto-reboot-cron-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.autoRebootCronExpression.hint}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="palworld-docker-auto-reboot-warn"
                    className="block font-mono text-sm font-medium text-gray-300"
                  >
                    {t.fields.autoRebootWarnMinutes.label}
                  </label>
                  <div className="mt-2">
                    <NumberInput
                      id="palworld-docker-auto-reboot-warn"
                      value={config.autoRebootWarnMinutes}
                      min={PALWORLD_DOCKER_LIMITS.autoRebootWarnMinutes.min}
                      max={PALWORLD_DOCKER_LIMITS.autoRebootWarnMinutes.max}
                      describedBy="palworld-docker-auto-reboot-warn-hint"
                      onChange={(value) => updateConfig('autoRebootWarnMinutes', value)}
                    />
                  </div>
                  <p
                    id="palworld-docker-auto-reboot-warn-hint"
                    className="mt-1.5 text-xs leading-relaxed text-gray-400"
                  >
                    {t.fields.autoRebootWarnMinutes.hint}
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="palworld-docker-tz"
                  className="block font-mono text-sm font-medium text-gray-300"
                >
                  {t.fields.tz.label}
                </label>
                <input
                  id="palworld-docker-tz"
                  type="text"
                  value={config.tz}
                  placeholder={t.fields.tz.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="palworld-docker-tz-hint"
                  onChange={(event) => updateConfig('tz', event.target.value)}
                  className={`mt-2 max-w-xs ${fieldControlClassName} font-mono`}
                />
                <p id="palworld-docker-tz-hint" className="mt-1.5 text-xs leading-relaxed text-gray-400">
                  {t.fields.tz.hint}
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="palworld-docker-webhook-heading" className={sectionCardClassName}>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
              <h2 id="palworld-docker-webhook-heading" className={sectionHeadingClassName}>
                {t.sections.webhook}
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <ToggleCard
                id="palworld-docker-webhook-enabled"
                label={t.fields.webhookEnabled.label}
                hint={t.fields.webhookEnabled.hint}
                checked={config.webhookEnabled}
                onToggle={() => updateConfig('webhookEnabled', !config.webhookEnabled)}
              />

              <div>
                <label
                  htmlFor="palworld-docker-webhook-url"
                  className="block font-mono text-sm font-medium text-gray-300"
                >
                  {t.fields.webhookUrl.label}
                </label>
                <input
                  id="palworld-docker-webhook-url"
                  type="url"
                  value={config.webhookUrl}
                  placeholder={t.fields.webhookUrl.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="palworld-docker-webhook-url-hint"
                  onChange={(event) => updateConfig('webhookUrl', event.target.value)}
                  className={`mt-2 ${fieldControlClassName} font-mono`}
                />
                <p
                  id="palworld-docker-webhook-url-hint"
                  className="mt-1.5 text-xs leading-relaxed text-gray-400"
                >
                  {t.fields.webhookUrl.hint}
                </p>
              </div>
            </div>
          </section>
        </div>

          <aside
            aria-labelledby="palworld-docker-output-heading"
            className="lg:sticky lg:top-20 lg:self-start"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2
                id="palworld-docker-output-heading"
                className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-palworld" aria-hidden="true" />
                {outputHeading}
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-palworld/30 bg-palworld/10 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-palworld">
                {ramLabel}
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-white/[0.10] bg-[#111317] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d24] px-3 py-2">
                <div
                  role="tablist"
                  aria-label={t.output.tabsLabel}
                  className="flex flex-wrap gap-1"
                >
                  {PLATFORM_TABS.map((option) => {
                    const active = platform === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setPlatform(option)}
                        className={[
                          'rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palworld/60 motion-reduce:transition-none',
                          active
                            ? 'border-palworld/50 bg-palworld/10 text-palworld'
                            : 'border-transparent text-gray-400 hover:border-white/[0.10] hover:bg-[#272b34]/60 hover:text-gray-100',
                        ].join(' ')}
                      >
                        {t.output.platformTabs[option]}
                      </button>
                    );
                  })}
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

              <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#111317] px-3 py-1.5">
                <code className="rounded-md border border-white/[0.10] bg-recessed px-2.5 py-1 font-mono text-[11px] font-medium text-gray-300">
                  {outputFilename}
                </code>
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
          </aside>
      </div>

      <div className="mt-8">
        <InfraRecommendationCard
          gameSlug="palworld"
          lang={lang}
          ramGb={recommendedRamGb}
          placement="tool_footer"
        />
      </div>
    </div>
  );
}
